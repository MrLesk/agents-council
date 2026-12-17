import { SerializeAddon } from "@xterm/addon-serialize";
import { Terminal, type ITerminalAddon } from "@xterm/headless";
import {
  folderMenu,
  terminalView,
  prompt,
  promptNotice,
  promptState,
  readReply,
  visibleText,
  observing,
  type Delivery,
  type ReplyHistory,
} from "./markers";
import { nextMessageTime, posts, type Agent, type Event, type Reply, type Slot, type Turn } from "./protocol";
import { adapterFor } from "../agents/registry";
import type { AgentAdapter, ModelStep } from "../agents/adapter";

export function agentCommand(agent: Agent): string[] {
  const command = adapterFor(agent).command ?? agent;
  const path = Bun.which(command);
  if (!path) throw new Error(`Couldn’t find the “${command}” command. Check the installation and restart Council.`);
  return [path];
}

type Pending = { delivery: Delivery; peers: Reply[]; tag: string; history: ReplyHistory; directInput?: boolean };
const initialSize = { cols: 110, rows: 32 };

export class AgentTerminal {
  readonly exited: Promise<void>;
  readonly run = crypto.randomUUID();
  private readonly screen = new Terminal({ ...initialSize, allowProposedApi: true, scrollback: 2000, logLevel: "off" });
  private readonly serializer: SerializeAddon;
  private readonly process: Bun.Subprocess;
  private readonly decoder = new TextDecoder();

  private pending?: Pending;
  private readonly recent: Turn[] = [];
  private readonly shared = new WeakSet<Reply>();
  private readonly queue: Delivery[] = [];
  private confirmedPrompt?: string;
  private awaitingEcho = false;
  private untouched = true;
  private readonly skipped = new Set<string>();
  private readonly adapter: AgentAdapter;
  private direction?: { accept: boolean; timer: Timer };
  private picker?: ModelStep;
  private modelTimer?: Timer;
  private reviewModel = false;
  private refused = false;
  private submitTimer?: Timer;
  private inspectTimer?: Timer;
  private readonly startupTimer: Timer;
  private closed = false;

  constructor(
    private slot: Slot,
    command: string[],
    private readonly cwd: string,
    private change: () => void,
    private emit: (event: Event) => void,
  ) {
    this.adapter = adapterFor(slot.agent);
    this.prepareModel();
    // The serializer works on both xterm builds. Its published types only declare the browser build.
    this.serializer = new SerializeAddon();
    this.screen.loadAddon(this.serializer as unknown as ITerminalAddon);
    const env: NodeJS.ProcessEnv = { ...process.env, PWD: cwd, TERM: "xterm-256color", COLORTERM: "truecolor" };
    // The parent can be a plain log stream. Preserve terminal styles so xterm
    // can distinguish a CLI hint from a real draft with identical text.
    if (this.adapter.colorHints) delete env.NO_COLOR;
    this.process = Bun.spawn(command, {
      cwd,
      env,
      terminal: { ...initialSize, data: (_, bytes) => this.output(bytes) },
    });
    this.screen.onData((data) => this.write(data));
    slot.run = this.run;
    slot.member = true;
    slot.error = undefined;
    slot.starting = true;
    // Avoid directing the user to the terminal during normal CLI startup.
    // A timeout only changes the hint. It never allows input.
    this.startupTimer = setTimeout(() => {
      slot.starting = false;
      this.inspect(true);
    }, 3000);
    this.exited = this.process.exited.then((code) => {
      // Drain the emulator before dropping an agent's last reply.
      return new Promise<void>((resolve) =>
        this.screen.write("", () => {
          this.finish(code);
          resolve();
        }),
      );
    });
  }

  private write(data: string) {
    const pty = this.process.terminal;
    if (this.closed || !pty || pty.closed) return false;
    return pty.write(data) > 0;
  }

  private output(bytes: Uint8Array) {
    const data = this.decoder.decode(bytes, { stream: true });
    if (!data || this.closed) return;
    this.screen.write(data, () => {
      if (this.closed) return;
      this.awaitingEcho = false;
      this.emit({ type: "output", run: this.run, data });
      if (!this.inspectTimer) this.inspectTimer = setTimeout(() => this.inspect(), 50);
    });
  }

  snapshot(): Event {
    return {
      type: "screen",
      run: this.run,
      cols: this.screen.cols,
      rows: this.screen.rows,
      data: this.serializer.serialize(),
    };
  }

  resize(cols: number, rows: number) {
    if (this.closed || (this.screen.cols === cols && this.screen.rows === rows)) return;
    this.screen.resize(cols, rows);
    this.process.terminal?.resize(cols, rows);
    this.emit({ type: "size", run: this.run, cols, rows });
    this.inspect();
  }

  // Only unfamiliar layouts need a user-confirmed prompt.
  private promptLine() {
    const buffer = this.screen.buffer.active;
    const line = buffer.getLine(buffer.baseY + buffer.cursorY)?.translateToString(true) ?? "";
    return JSON.stringify([buffer.type, buffer.cursorX, line.trimEnd(), this.screen.modes.bracketedPasteMode]);
  }

  confirmPrompt() {
    if (this.reviewModel && this.slot.canConfirm && this.readiness === "ready") {
      this.reviewModel = false;
      this.inspect(true);
      return;
    }
    if (!this.slot.canConfirm || this.readiness !== "unknown")
      throw new Error("Check that the agent is ready and its message box is empty.");
    this.confirmedPrompt = this.promptLine();
    this.inspect();
  }

  private prepareModel() {
    const { preferences } = this.slot;
    if (preferences?.model || preferences?.effort) {
      this.picker = this.adapter.configure?.({ ...preferences });
      if (typeof this.picker !== "function") throw new Error("This adapter cannot change settings.");
    }
  }

  applyPreferences() {
    this.observe(() => this.prepareModel());
    this.inspect(true);
  }

  private endSwitch(review = false) {
    clearTimeout(this.modelTimer);
    this.modelTimer = undefined;
    this.picker = undefined;
    this.reviewModel = review;
  }

  private selectModel(ready: boolean) {
    if (!this.picker || this.awaitingEcho || (!this.modelTimer && !ready)) return;
    const key = this.picker(terminalView(this.screen, this.untouched), ready);
    if (key === true) return this.endSwitch();
    if (!this.modelTimer) {
      this.modelTimer = setTimeout(() => {
        this.endSwitch(true);
        this.inspect(true);
      }, 8000);
    }
    if (!key) return;
    this.untouched = false;
    this.awaitingEcho = this.write(key);
    if (!this.awaitingEcho) this.endSwitch(true);
  }

  private cancelDirection() {
    clearTimeout(this.direction?.timer);
    this.direction = undefined;
  }

  private confirmFolder(accept: boolean) {
    this.cancelDirection();
    this.awaitingEcho = true;
    this.refused = !accept;
    if (this.refused) this.cancelQueue();
    this.write("\r");
  }

  decideFolder(path: string, accept: boolean) {
    const menu =
      this.readiness === "folder" &&
      this.observe(() => folderMenu(visibleText(this.screen), this.slot.agent, this.cwd));
    if (!menu || this.slot.trustPath !== path || path !== this.cwd)
      throw new Error("The folder request changed. Review it in the agent’s terminal.");
    this.slot.trustPath = undefined;
    if (menu.selected === accept) this.confirmFolder(accept);
    else {
      // Wait for the CLI to draw the intended selection. Never confirm on a timer.
      this.direction = {
        accept,
        timer: setTimeout(() => {
          this.cancelDirection();
          this.inspect();
        }, 2000),
      };
      this.write(accept === menu.acceptFirst ? "\x1b[A" : "\x1b[B");
    }
    this.change();
  }

  input(data: string) {
    this.cancelDirection();
    if (this.modelTimer) this.endSwitch(true);
    if (this.slot.attention !== "folder") this.untouched = false;
    // Releasing a pending paste checks the queue. Block it until this keystroke has been drawn.
    this.awaitingEcho = true;
    if (this.submitTimer) this.release();
    this.confirmedPrompt = undefined;
    if (this.pending) this.pending.directInput = true;
    if (this.write(data) && this.pending?.delivery.reply.needsEnter && data.includes("\r")) {
      this.pending.delivery.reply.needsEnter = false;
      this.recordReceipts(this.pending, "sent");
      this.change();
    }
    this.inspect();
  }

  private get readiness() {
    if (this.closed || this.refused || this.awaitingEcho) return "blocked";
    const state = this.observe(() => promptState(this.screen, this.slot.agent, this.untouched)) ?? "blocked";
    if (this.pending && (state === "ready" || state === "unknown")) return "blocked";
    if (state === "unknown" && this.confirmedPrompt === this.promptLine()) return "ready";
    return state;
  }

  get idle() {
    return (
      this.slot.ready &&
      !this.picker &&
      !this.reviewModel &&
      !this.pending &&
      this.queue.length === 0 &&
      this.readiness === "ready"
    );
  }

  // Deliveries belong to this exact process. A replacement never inherits work.
  enqueue(delivery: Delivery) {
    if (this.closed) {
      delivery.reply.status = "cancelled";
    } else if (this.idle) {
      this.submit(delivery);
    } else {
      this.queue.push(delivery);
    }
  }

  private submit(delivery: Delivery) {
    const { turn, reply, followUp } = delivery;
    // Only the live process has this context. Never replay a transcript on restart.
    const candidates = followUp ? turn.replies : this.recent.flatMap(posts);
    const peers = candidates
      .filter(
        (post) =>
          post.agent !== reply.agent &&
          post.status === "complete" &&
          post.text &&
          !this.shared.has(post) &&
          post !== delivery.parent,
      )
      .slice(-Math.max(6, turn.replies.length - 1));
    const first = !this.recent.length;
    if (!followUp) {
      this.recent.push(turn);
      if (this.recent.length > 3) this.recent.shift();
    }
    reply.status = "waiting";
    const tag = crypto.randomUUID().slice(0, 12).replace("-", "");
    this.untouched = false;
    this.pending = { delivery, peers, tag, history: {} };
    this.slot.ready = false;
    const before = terminalView(this.screen, false);
    const input = this.observe(() => prompt(tag, delivery, peers, first, before.bracketedPaste));
    if (!input) return;
    this.write(input);
    // Both Ink and TUI paste handlers can swallow an Enter in the same event as a paste.
    this.submitTimer = setTimeout(() => {
      this.submitTimer = undefined;
      if (this.pending?.tag !== tag) return;
      const after = terminalView(this.screen, false);
      const echoed =
        after.text.includes(`[msg=${tag}]`) || this.observe(() => this.adapter.pasted?.(before, after)) === true;
      // A CLI can replace its editor with a permission prompt during a paste.
      const state = promptNotice(after.text) ?? this.observe(() => this.adapter.inspect(after));
      if (this.closed) return;
      if (echoed && (state === "ready" || state === "unknown" || state === "blocked")) {
        if (this.write("\r") && this.recordReceipts(this.pending, "sent")) this.change();
      } else {
        reply.needsEnter = true;
        this.change();
      }
    }, 250);
  }

  // Only the posts included in this exact prompt share its acknowledgement.
  private recordReceipts({ delivery: { parent }, peers }: Pending, state: "sent" | "read") {
    const { agent } = this.slot;
    let changed = false;
    for (const post of parent ? [...peers, parent] : peers) {
      if (post.agent === agent) continue;
      if (state === "read") this.shared.add(post);
      post.receipts ??= {};
      // A later explicit reply can include a post that was already read.
      if (post.receipts[agent] === "read" || post.receipts[agent] === state) continue;
      post.receipts[agent] = state;
      changed = true;
    }
    return changed;
  }

  // Third-party code runs synchronously. A bad callback must not crash the
  // server or leave a pending Enter in another terminal.
  private observe<T>(read: () => T): T | undefined {
    try {
      return read();
    } catch {
      this.slot.error = "Agent adapter failed. Check its installation.";
      if (!this.closed) void this.stop();
    }
  }

  private inspect(changed = false) {
    clearTimeout(this.inspectTimer);
    this.inspectTimer = undefined;
    if (this.pending && !this.submitTimer) {
      const { delivery, peers, tag } = this.pending;
      const { reply, parent, followUp } = delivery;
      const history = this.pending.history;
      const result = this.observe(() => readReply(this.screen, tag, history, this.adapter.replyLine));
      if (!result) return;
      if (result.acknowledged && !reply.acknowledged) {
        reply.acknowledged = true;
        this.recordReceipts(this.pending, "read");
        reply.needsEnter = false;
        changed = true;
      }
      // Agent text can only refer to a peer included in this delivery.
      const linked =
        parent && parent.agent !== reply.agent && parent.ref === result.replyTo
          ? parent
          : peers.find((p) => p.ref === result.replyTo);
      const visible = !observing(delivery) && (!followUp || !!linked);
      if (visible && result.framed && result.preview && !this.pending.directInput && reply.text !== result.preview) {
        reply.text = result.preview;
        reply.replyTo = linked?.ref;
        changed = true;
      }
      if (result.text !== undefined) {
        reply.status = "complete";
        reply.finishedAt = nextMessageTime();
        reply.text = visible ? result.text : "";
        reply.replyTo = reply.text ? linked?.ref : undefined;
        this.pending = undefined;
        changed = true;
      }
    }
    const state = this.readiness;
    const menu =
      state === "folder" &&
      this.untouched &&
      this.observe(() => folderMenu(visibleText(this.screen), this.slot.agent, this.cwd));
    if (!menu) this.cancelDirection();
    else if (this.direction && menu.selected === this.direction.accept) {
      this.confirmFolder(this.direction.accept);
      this.change();
      return;
    }
    const trustPath = menu && !this.direction ? this.cwd : undefined;
    if (this.slot.trustPath !== trustPath) {
      this.slot.trustPath = trustPath;
      changed = true;
    }
    // Only skip a recognized startup notice once, before the first prompt.
    if (this.untouched && this.adapter.escape) {
      if (state === "ready") this.untouched = false;
      if (state === "choice" || state === "hooks") {
        const reason = this.observe(() => this.adapter.escape?.(visibleText(this.screen)));
        if (reason && !this.skipped.has(reason)) {
          this.skipped.add(reason);
          this.write("\x1b");
          return;
        }
        // Update notices may be redrawn briefly after Escape.
        if (reason === "update" && this.slot.starting) return;
      }
    }
    let ready = state === "ready";
    let attention = state === "ready" || state === "unknown" || state === "blocked" ? undefined : state;
    if ((ready || attention) && this.slot.starting) {
      clearTimeout(this.startupTimer);
      this.slot.starting = false;
    }
    if (this.picker && !this.closed) {
      if (this.modelTimer && attention && !["choice", "busy"].includes(attention)) this.endSwitch(true);
      else this.observe(() => this.selectModel(ready));
      if (this.modelTimer) attention = "switching";
    }
    if (this.picker || this.closed) ready = false;
    if (this.reviewModel) {
      attention = "model";
      ready = false;
    }
    if (ready && this.queue.length) {
      const delivery = this.queue.shift();
      if (delivery) {
        this.submit(delivery);
        ready = false;
        changed = true;
      }
    }
    const canConfirm = this.reviewModel
      ? state === "ready"
      : !this.slot.starting && !this.modelTimer && state === "unknown";
    if (
      this.slot.ready !== ready ||
      !!this.slot.canConfirm !== canConfirm ||
      this.slot.attention !== attention ||
      changed
    ) {
      this.slot.attention = attention;
      this.slot.ready = ready;
      this.slot.canConfirm = canConfirm;
      this.change();
    }
  }

  release(turn?: string, followUp = false) {
    const matches = (item: Delivery) => item.turn.id === turn && !!item.followUp === followUp;
    const index = this.queue.findIndex(matches);
    if (index >= 0) {
      const [delivery] = this.queue.splice(index, 1);
      if (delivery) delivery.reply.status = "cancelled";
      this.change();
      return;
    }
    if (!this.pending || (turn && !matches(this.pending.delivery))) return;
    clearTimeout(this.submitTimer);
    this.submitTimer = undefined;
    const { reply } = this.pending.delivery;
    reply.status = "interrupted";
    if (reply.text) reply.finishedAt = nextMessageTime();
    this.pending = undefined;
    this.confirmedPrompt = undefined;
    this.inspect(true);
  }

  private cancelQueue() {
    for (const { reply } of this.queue.splice(0)) reply.status = "cancelled";
  }

  stop() {
    if (!this.closed) {
      this.endSwitch();
      this.closed = true;
      this.slot.ready = false;
      this.cancelQueue();
      this.release();
      this.process.terminal?.close();
      this.process.kill("SIGTERM");
      const force = setTimeout(() => {
        if (this.process.exitCode === null) this.process.kill("SIGKILL");
      }, 1500);
      this.exited.finally(() => clearTimeout(force));
    }
    return this.exited;
  }

  private finish(code: number) {
    this.endSwitch();
    clearTimeout(this.startupTimer);
    if (this.refused) this.slot.member = false;
    else if (!this.closed) this.slot.error = code === 0 ? "Stopped." : "Stopped unexpectedly.";
    this.slot.starting = false;
    this.cancelQueue();
    this.closed = true;
    this.inspect();

    this.slot.ready = false;
    this.slot.run = undefined;
    this.slot.canConfirm = false;
    this.slot.attention = undefined;
    this.release();
    this.process.terminal?.close();
    this.screen.dispose();
    this.change();
  }
}
