import type { FormEvent } from "react";
import { user } from "~/configs";
import AsciiWallpaper from "~/shell/AsciiWallpaper";
import type { SessionActions } from "~/types";

export default function Login({
  enterDesktop,
  sleep,
  restart,
  shutDown
}: SessionActions) {
  const [password, setPassword] = useState("");
  const [invalid, setInvalid] = useState(false);

  const enter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password === user.password) enterDesktop();
    else setInvalid(true);
  };

  return (
    <main className="os-shell os-entry os-login">
      <AsciiWallpaper />
      <section className="os-entry-content os-login-panel">
        <span className="os-entry-icon i-lucide:terminal" aria-hidden="true" />
        <h1>ASCII OS</h1>
        <form onSubmit={enter}>
          {user.password && (
            <label className="os-password-label">
              Password
              <input
                className="os-input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
          )}
          {invalid && <p role="alert">Incorrect password</p>}
          <button className="os-action os-action-primary" type="submit">
            Enter desktop
            <span className="os-icon i-lucide:arrow-right" aria-hidden="true" />
          </button>
        </form>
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
