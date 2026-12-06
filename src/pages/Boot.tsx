import type { Dispatch } from "react";
import type { SessionEvent, SessionScreen } from "~/shell/session";
import { orbitalBootMark } from "~/shell/wallpaper";

interface BootProps {
  screen: Extract<SessionScreen, "off" | "sleep" | "boot">;
  dispatch: Dispatch<SessionEvent>;
}

export default function Boot({ screen, dispatch }: BootProps) {
  useEffect(() => {
    if (screen !== "boot") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => dispatch("booted"), reduced ? 100 : 900);
    return () => window.clearTimeout(timer);
  }, [screen, dispatch]);

  return (
    <main className="os-shell os-entry">
      <section className="os-entry-content">
        <pre className="os-boot-art" aria-hidden="true">
          {orbitalBootMark}
        </pre>
        <h1>ASCII OS</h1>
        {screen === "boot" ? (
          <div
            className="os-boot-progress"
            role="progressbar"
            aria-label="Starting ASCII OS"
          >
            <span />
          </div>
        ) : (
          <button className="os-action" onClick={() => dispatch("power")}>
            {screen === "sleep" ? "Wake desktop" : "Power on"}
          </button>
        )}
      </section>
    </main>
  );
}
