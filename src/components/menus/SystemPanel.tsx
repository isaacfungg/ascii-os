import BiosSettings from "./BiosSettings";
import type { SessionActions } from "~/types";

export type ShellPanel = "system" | "settings" | "network";

interface SystemPanelProps extends Omit<SessionActions, "enterDesktop"> {
  panel: ShellPanel;
  playing: boolean;
  toggleAudio: () => void;
  inspectPlanet?: () => void;
}

export default function SystemPanel({
  panel,
  playing,
  toggleAudio,
  inspectPlanet,
  lock,
  sleep,
  restart,
  shutDown
}: SystemPanelProps) {
  const wifi = useStore((state) => state.wifi);
  const settings = useStore.getState();

  if (panel === "system") {
    return (
      <div className="os-system-menu" aria-label="Session controls">
        <button onClick={lock}>Lock screen</button>
        <button onClick={sleep}>Sleep</button>
        <button onClick={restart}>Restart</button>
        <button onClick={shutDown}>Shut down</button>
        {inspectPlanet && (
          <button type="button" onClick={inspectPlanet}>
            Inspect planet
          </button>
        )}
      </div>
    );
  }

  if (panel === "settings")
    return <BiosSettings playing={playing} toggleAudio={toggleAudio} />;

  return (
    <section className="os-settings" aria-label="Network">
      <label className="os-setting-row">
        <span>Wi-Fi</span>
        <input type="checkbox" checked={wifi} onChange={settings.toggleWIFI} />
      </label>
    </section>
  );
}
