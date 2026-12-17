import { Alert, Button, CouncilMark, IconButton } from "./library";
import { ArrowLeft, Menu } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { nameOf, type Agent, type Slot } from "../../../core/protocol";
import { useCouncil } from "./hooks/useCouncil";
import { Conversation } from "./components/Conversation";
import { appendQuote, type Draft } from "./components/Composer";
import { TerminalView } from "./components/TerminalView";
import { Members } from "./components/Members";
import { Sidebar } from "./components/Sidebar";
import { Projects } from "./components/Projects";
import { ChatOptions } from "./components/ChatOptions";
import { PrintChat } from "./components/Transcript";

export function App() {
  const { workspace, send, connected, error, setError, terminal } = useCouncil();
  const [tab, setTab] = useState<Agent>();
  const [reviewRun, setReviewRun] = useState<string>();
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, ReadonlySet<string>>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  function open(agent?: Agent) {
    setError("");
    if (agent && workspace && !workspace.room.slots.find((s) => s.agent === agent)?.run) {
      send({ type: "start", room: workspace.room.id, agent, project: workspace.room.project });
    }
    setReviewRun(undefined);
    setTab(agent);
    setMenu(false);
  }

  useEffect(() => {
    const room = workspace?.room;
    if (!room) return;
    const draft = drafts[room.id];
    if (!draft?.sending) return;
    const sent = room.turns.some((t) => t.id === draft.sending);
    if (sent || error || !connected) {
      setDrafts((prev) => ({
        ...prev,
        [room.id]: sent
          ? { text: "", excluded: draft.replyTo?.previous ?? draft.excluded }
          : { ...draft, sending: undefined },
      }));
    }
  }, [workspace, drafts, error, connected]);

  // Do not reopen an old terminal view when a new process starts for the same agent.
  useEffect(() => {
    if (!connected || workspace?.room.slots.some((s) => s.agent === tab && s.error && !s.run)) setTab(undefined);
  }, [connected, workspace, tab]);

  const back = useCallback(() => {
    setReviewRun(undefined);
    document.getElementById("message")?.focus({ preventScroll: true });
  }, []);
  function setup(slot: Slot) {
    setTab(undefined);
    setReviewRun(slot.run);
  }

  if (!workspace)
    return (
      <div className="connecting">
        <CouncilMark />
        Connecting to Council…
      </div>
    );
  const { room } = workspace;
  const slot = room.slots.find((s) => s.agent === tab);
  const review = room.slots.find((s) => s.run && s.run === reviewRun);
  const draft = drafts[room.id] ?? { text: "", excluded: [] };
  const failure = room.slots.find((s) => s.error);

  function edit(draft: Draft) {
    setDrafts((prev) => ({ ...prev, [room.id]: draft }));
  }
  function compose() {
    open();
    requestAnimationFrame(() => document.getElementById("message")?.focus({ preventScroll: true }));
  }
  function quote(agent: Agent, text: string) {
    if (draft.sending) return;
    compose();
    edit(appendQuote(draft, room.slots, agent, text));
  }
  function summon(agents: Agent[]) {
    compose();
    edit({ ...draft, excluded: draft.excluded.filter((a) => !agents.includes(a)) });
    for (const agent of agents) send({ type: "start", room: room.id, agent, project: room.project });
  }
  function close() {
    if (
      !confirm(
        "Delete this chat and its attachments? This stops the agents in this chat. Your original files stay in place.",
      )
    )
      return;
    open();
    send({ type: "close", room: room.id });
  }

  const showIntro = connected && !room.turns.length && !slot?.run && !review;
  const projectPicker = (
    <Projects
      key={room.id + room.project}
      placement={showIntro ? "intro" : "header"}
      workspace={workspace}
      send={send}
      back={compose}
    />
  );
  const intro = showIntro ? (
    <div className="intro">
      <div className="emblem">
        <CouncilMark />
      </div>
      <h1>What should we discuss?</h1>
      {projectPicker}
    </div>
  ) : null;

  return (
    <div className="app">
      {menu && <Button variant="bare" className="scrim" aria-label="Close menu" onClick={() => setMenu(false)} />}
      <Sidebar workspace={workspace} menu={menu} connected={connected} send={send} back={compose} />
      <main>
        <header>
          <IconButton icon={Menu} className="menu" label="Menu" onClick={() => setMenu(true)} />
          {slot?.run ? (
            <Button
              variant="accent"
              className="back"
              onClick={() => open()}
              aria-label="Back to chat"
              title="Back to chat"
            >
              <ArrowLeft />
              Chat
            </Button>
          ) : null}
          <div className="chat-heading">
            <h2>{room.name || "New chat"}</h2>
            {!showIntro && projectPicker}
          </div>
          <Members {...{ room, open, summon, setup, send }} />
          <ChatOptions key={room.id} room={room} send={send} close={close} />
        </header>
        {failure && !error && (
          <Alert>
            <span>
              {nameOf(failure.agent)} · {failure.error}
            </span>
            <Button variant="quiet" onClick={() => summon([failure.agent])}>
              Try again
            </Button>
          </Alert>
        )}
        {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
        {!connected ? (
          <div className="connecting">Reconnecting…</div>
        ) : slot?.run ? (
          <TerminalView
            key={slot.run}
            room={room.id}
            slot={slot}
            run={slot.run}
            send={send}
            terminal={terminal}
            quote={(text) => quote(slot.agent, text)}
            back={() => open()}
          />
        ) : (
          <Conversation
            key={room.id}
            intro={intro}
            collapsed={collapsed[room.id]}
            onCollapse={(refs) => setCollapsed((prev) => ({ ...prev, [room.id]: refs }))}
            {...{ room, send, open, quote, draft, edit, summon, terminal, review, back, setup }}
          />
        )}
      </main>
      <PrintChat room={room} />
    </div>
  );
}
