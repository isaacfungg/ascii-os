import { useEffect, useState, type Dispatch } from "react";
import {
  AsciiLoading,
  AsciiProgress,
  AsciiStatus,
  TerminalHeading
} from "~/shell/AsciiUI";
import { resolveAnimationMode } from "~/shell/animation-mode";
import { useAnimationPreferences } from "~/shell/animation-preferences";
import type { SessionEvent, SessionScreen } from "~/shell/session";
import { orbitalBootMark } from "~/shell/wallpaper";

const diagnostics = [
  "Initialize desktop shell",
  "Mount browser workspace",
  "Prepare application registry",
  "Configure display and motion",
  "Hand off to the desktop"
];

const stageDelays = {
  full: [420, 515, 460, 550, 490, 620],
  subtle: [315, 380, 340, 410, 365, 480]
} as const;

interface BootProps {
  screen: Extract<SessionScreen, "off" | "sleep" | "boot" | "starting">;
  dispatch: Dispatch<SessionEvent>;
}

export default function Boot({ screen, dispatch }: BootProps) {
  const booting = screen === "boot" || screen === "starting";
  const preference = useAnimationPreferences((state) => state.preference);
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    if (!booting) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let step = 0;

    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const mode = resolveAnimationMode(preference, reduced.matches);
      timer = window.setTimeout(
        () => {
          if (mode === "off" || step === diagnostics.length) {
            dispatch("booted");
            return;
          }
          setCompleted(++step);
          schedule();
        },
        mode === "off" ? 0 : stageDelays[mode][step]
      );
    };

    schedule();
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [booting, dispatch, preference]);

  const progress = Math.round((completed / diagnostics.length) * 100);

  return (
    <main className={`os-shell os-entry${booting ? " os-initializing" : ""}`}>
      <section className="os-entry-content">
        <pre className="os-boot-art" aria-hidden="true">
          {orbitalBootMark}
        </pre>
        <h1>ASCII OS</h1>
        {booting ? (
          <div className="os-boot-console">
            <TerminalHeading>Startup diagnostics</TerminalHeading>
            <ol className="os-boot-log" aria-label="Startup stages">
              {diagnostics.map((label, index) => (
                <li
                  key={label}
                  data-stage={
                    index < completed
                      ? "complete"
                      : index === completed
                        ? "current"
                        : "pending"
                  }
                >
                  <AsciiStatus>
                    {index < completed ? "OK" : index === completed ? "··" : "  "}
                  </AsciiStatus>
                  <span>{label}</span>
                </li>
              ))}
            </ol>
            <div className="os-boot-progress">
              <AsciiProgress label="System initialization" value={progress} />
              <span aria-hidden="true">{progress}%</span>
            </div>
            <AsciiLoading>
              {completed === diagnostics.length ? "Ready" : "Initializing…"}
            </AsciiLoading>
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
