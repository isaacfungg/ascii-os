import { portfolio } from "~/portfolio/content";
import { AsciiIndicator, BracketButton } from "~/shell/AsciiUI";
import AsciiWallpaper from "~/shell/AsciiWallpaper";
import type { SessionActions } from "~/types";

export default function Login({
  enterDesktop,
  sleep,
  restart,
  shutDown
}: SessionActions) {
  const { winWidth, winHeight } = useWindowSize();
  const { name, portrait } = portfolio.profile;
  return (
    <main className="os-shell os-entry os-login">
      <AsciiWallpaper width={winWidth} height={winHeight} />
      <section className="os-entry-content os-login-panel" aria-labelledby="login-user">
        <img
          className="os-login-portrait"
          src={portrait.src}
          width={portrait.width}
          height={portrait.height}
          alt=""
        />
        <h1 id="login-user">
          {name}
          <AsciiIndicator glyph="_" />
        </h1>
        <form
          className="os-login-form"
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            event.currentTarget.reset();
            enterDesktop();
          }}
        >
          <label htmlFor="desktop-password">
            Password <span>(optional)</span>
          </label>
          <input
            id="desktop-password"
            type="password"
            autoComplete="off"
            aria-describedby="desktop-sign-in-help"
            autoFocus
          />
          <BracketButton type="submit">Sign In</BracketButton>
        </form>
        <p id="desktop-sign-in-help">Simulated sign-in. Leave the password blank.</p>
        <a
          className="underline"
          href={`${import.meta.env.BASE_URL}portfolio-summary.html`}
        >
          View portfolio summary
        </a>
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
