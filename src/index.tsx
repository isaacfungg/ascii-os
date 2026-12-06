import React from "react";
import { createRoot } from "react-dom/client";

import Desktop from "~/pages/Desktop";
import Login from "~/pages/Login";
import Boot from "~/pages/Boot";
import { transitionSession } from "~/shell/session";

import "@unocss/reset/tailwind.css";
import "uno.css";
import "katex/dist/katex.min.css";
import "~/styles/index.css";

export default function App() {
  const [screen, dispatch] = useReducer(transitionSession, "login");
  const actions = {
    enterDesktop: () => dispatch("enter"),
    lock: () => dispatch("lock"),
    shutDown: () => dispatch("shutdown"),
    restart: () => dispatch("restart"),
    sleep: () => dispatch("sleep")
  };

  if (screen === "desktop") return <Desktop {...actions} />;
  if (screen === "login") return <Login {...actions} />;
  return <Boot screen={screen} dispatch={dispatch} />;
}

const rootElement = document.getElementById("root") as HTMLElement;
const root = createRoot(rootElement);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
