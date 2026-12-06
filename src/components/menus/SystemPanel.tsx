import { music } from "~/configs";
import type { SessionActions } from "~/types";

export type ShellPanel = "system" | "settings" | "network";

interface SystemPanelProps extends Omit<SessionActions, "enterDesktop"> {
  panel: ShellPanel;
  playing: boolean;
  toggleAudio: () => void;
}

export default function SystemPanel({
  panel,
  playing,
  toggleAudio,
  lock,
  sleep,
  restart,
  shutDown
}: SystemPanelProps) {
  const wifi = useStore((state) => state.wifi);
  const bluetooth = useStore((state) => state.bluetooth);
  const sharing = useStore((state) => state.airdrop);
  const dark = useStore((state) => state.dark);
  const brightness = useStore((state) => state.brightness);
  const fullscreen = useStore((state) => state.fullscreen);
  const volume = useStore((state) => state.volume);
  const settings = useStore.getState();

  if (panel === "system") {
    return (
      <div className="os-system-menu" aria-label="Session controls">
        <button onClick={lock}>Lock screen</button>
        <button onClick={sleep}>Sleep</button>
        <button onClick={restart}>Restart</button>
        <button onClick={shutDown}>Shut down</button>
      </div>
    );
  }

  return (
    <section
      className="os-settings"
      aria-label={panel === "network" ? "Network" : "Settings"}
    >
      {panel === "settings" && <h2>Settings</h2>}
      <label className="os-setting-row">
        <span>Wi-Fi</span>
        <input type="checkbox" checked={wifi} onChange={settings.toggleWIFI} />
      </label>
      {panel === "settings" && (
        <>
          <label className="os-setting-row">
            <span>Bluetooth</span>
            <input
              type="checkbox"
              checked={bluetooth}
              onChange={settings.toggleBluetooth}
            />
          </label>
          <label className="os-setting-row">
            <span>Nearby sharing</span>
            <input type="checkbox" checked={sharing} onChange={settings.toggleAirdrop} />
          </label>
          <label className="os-setting-row">
            <span>Dark app appearance</span>
            <input type="checkbox" checked={dark} onChange={settings.toggleDark} />
          </label>
          <label className="os-setting-range">
            <span>Brightness</span>
            <input
              type="range"
              min="0"
              max="100"
              value={brightness}
              onChange={(event) => settings.setBrightness(event.target.valueAsNumber)}
            />
          </label>
          <label className="os-setting-range">
            <span>Volume</span>
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(event) => settings.setVolume(event.target.valueAsNumber)}
            />
          </label>
          <button
            className="os-action"
            onClick={() => settings.toggleFullScreen(!fullscreen)}
          >
            {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          </button>
          <div className="os-track">
            <div>
              <div>{music.title}</div>
              <small>{music.artist}</small>
            </div>
            <button
              className="os-action"
              onClick={toggleAudio}
              aria-label={playing ? "Pause music" : "Play music"}
            >
              <span
                className={`os-icon ${playing ? "i-lucide:pause" : "i-lucide:play"}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
