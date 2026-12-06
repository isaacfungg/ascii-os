import AsciiWallpaper from "~/shell/AsciiWallpaper";
import type { SessionActions } from "~/types";

export default function Login({
  enterDesktop,
  sleep,
  restart,
  shutDown
}: SessionActions) {
  const { winWidth, winHeight } = useWindowSize();
  return (
    <main className="os-shell os-entry os-login">
      <AsciiWallpaper width={winWidth} height={winHeight} />
      <section className="os-entry-content os-login-panel">
        <span className="os-entry-icon i-lucide:terminal" aria-hidden="true" />
        <h1>ASCII OS</h1>
        <button
          className="os-action os-action-primary"
          type="button"
          onClick={enterDesktop}
        >
          Enter desktop
          <span className="os-icon i-lucide:arrow-right" aria-hidden="true" />
        </button>
      </section>
      <nav className="os-power-controls" aria-label="Power controls">
        <button className="os-action" onClick={sleep}>
          Sleep
        </button>
        <button className="os-action" onClick={restart}>
          Restart
        </button>
        <button className="os-action" onClick={shutDown}>
          Shut down
        </button>
      </nav>
    </main>
  );
}
