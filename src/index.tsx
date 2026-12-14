import { Analytics } from "~/shell/Analytics";
import { CrtSignalFilter } from "~/shell/CrtSignalFilter";
import { syncAnimationPreferences } from "~/shell/animation-preferences";
import { AsciiLoading } from "~/shell/AsciiUI";
import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

import Login from "~/pages/Login";
import Boot from "~/pages/Boot";
import { transitionSession } from "~/shell/session";
import { ShellRecovery } from "~/shell/ShellRecovery";

import "@unocss/reset/tailwind.css";
import "uno.css";
import "~/styles/index.css";

const fontPreview = new URLSearchParams(window.location.search).get("font");
const previewFonts = ["space-mono", "departure-mono", "jetbrains-mono", "vt323"];
if (fontPreview && previewFonts.includes(fontPreview)) {
  document.documentElement.dataset.uiFont = fontPreview;
}

const stopSyncingAnimation = syncAnimationPreferences();
import.meta.hot?.dispose(stopSyncingAnimation);

const loadDesktop = () => import("~/pages/Desktop");
const Desktop = lazy(loadDesktop);

export default function App() {
  const [screen, dispatch] = useReducer(transitionSession, "login");
  const actions = {
    enterDesktop: () => {
      void loadDesktop().catch(() => undefined);
      dispatch("enter");
    },
    lock: () => dispatch("lock"),
    shutDown: () => dispatch("shutdown"),
    restart: () => dispatch("restart"),
    restartFromBlackHole: () => dispatch("black-hole-restart"),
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
  return <Boot key={screen} screen={screen} dispatch={dispatch} />;
}

const rootElement = document.getElementById("root") as HTMLElement;
const root = createRoot(rootElement);

root.render(
  <React.StrictMode>
    <CrtSignalFilter />
    <ShellRecovery>
      <App />
      <Analytics />
    </ShellRecovery>
  </React.StrictMode>
);
