import { Component, type ReactNode } from "react";

// Keep recovery in the entry bundle so even a missing desktop chunk is recoverable.
export class ShellRecovery extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="os-shell os-entry" style={{ overflow: "auto" }}>
        <section className="os-entry-content">
          <h1>ASCII OS</h1>
          <p role="alert" id="recovery-alert">
            The desktop could not start or stopped unexpectedly.
          </p>
          <p id="recovery-warning">Reloading may discard unsaved work.</p>
          <button
            type="button"
            className="os-action"
            autoFocus
            aria-describedby="recovery-alert recovery-warning"
            onClick={() => window.location.reload()}
          >
            Reload Desktop
          </button>
        </section>
      </main>
    );
  }
}
