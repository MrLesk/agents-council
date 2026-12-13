import "@xterm/xterm/css/xterm.css";
import { createRoot } from "react-dom/client";

import { App } from "./app";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element not found.");
}

if (window.top === window.self) createRoot(container).render(<App />);
