import { AsciiLoading } from "~/shell/AsciiUI";
import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

import Login from "~/pages/Login";
import Boot from "~/pages/Boot";
import { transitionSession } from "~/shell/session";

import "@unocss/reset/tailwind.css";
import "uno.css";
import "~/styles/index.css";

const Desktop = lazy(() => import("~/pages/Desktop"));

export default function App() {
  const [screen, dispatch] = useReducer(transitionSession, "login");
  const actions = {
    enterDesktop: () => dispatch("enter"),
    lock: () => dispatch("lock"),
    shutDown: () => dispatch("shutdown"),
    restart: () => dispatch("restart"),
    sleep: () => dispatch("sleep")
  };

  if (screen === "desktop") {
    return (
      <Suspense
        fallback={
          <main className="os-shell os-entry" role="status">
            <AsciiLoading>Loading desktop…</AsciiLoading>
          </main>
        }
      >
        <Desktop {...actions} />
      </Suspense>
    );
  }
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
