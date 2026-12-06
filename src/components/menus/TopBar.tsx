import { format } from "date-fns";
import { isFullScreen } from "~/utils";
import { music } from "~/configs";
import type { RefObject } from "react";
import type { SessionActions } from "~/types";
import type { ShellPanel } from "./SystemPanel";

interface TopBarProps extends SessionActions {
  title: string;
  searchRef: RefObject<HTMLButtonElement>;
  searchOpen: boolean;
  hide: boolean;
  toggleSpotlight: () => void;
}

export default function TopBar(props: TopBarProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const systemRef = useRef<HTMLButtonElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);
  const networkRef = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<ShellPanel | null>(null);
  const [date, setDate] = useState(() => new Date());
  const wifi = useStore((state) => state.wifi);
  const volume = useStore((state) => state.volume);
  const [, audioState, controls] = useAudio({ src: music.audio, autoReplay: true });

  useClickOutside(panelRef, () => setPanel(null), [systemRef, settingsRef, networkRef]);
  useInterval(() => setDate(new Date()), 1000 * 30);

  useEffect(() => {
    const sync = () => useStore.getState().toggleFullScreen(isFullScreen());
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    controls.volume(volume / 100);
  }, [volume]);

  const togglePanel = (target: ShellPanel) =>
    setPanel((current) => (current === target ? null : target));

  const sessionAction = (action: () => void) => () => {
    controls.pause();
    action();
  };

  return (
    <header
      className={`os-topbar ${props.hide ? "os-chrome-hidden" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && panel) {
          const trigger = {
            system: systemRef,
            settings: settingsRef,
            network: networkRef
          };
          trigger[panel].current?.focus();
          setPanel(null);
        }
      }}
    >
      <div className="os-topbar-start">
        <button
          type="button"
          className="os-brand os-topbar-button"
          aria-label="ASCII OS system menu"
          aria-expanded={panel === "system"}
          ref={systemRef}
          onClick={() => togglePanel("system")}
        >
          <span className="os-icon i-lucide:terminal" aria-hidden="true" />
          <span>ASCII OS</span>
        </button>
        <span className="os-active-app" title={props.title}>
          {props.title}
        </span>
      </div>
      <div className="os-topbar-end">
        <Battery />
        <button
          type="button"
          className="os-topbar-button os-network-button"
          aria-label="Wi-Fi settings"
          aria-expanded={panel === "network"}
          ref={networkRef}
          onClick={() => togglePanel("network")}
        >
          <span
            className={`os-icon ${wifi ? "i-lucide:wifi" : "i-lucide:wifi-off"}`}
            aria-hidden="true"
          />
        </button>
        <button
          className="os-topbar-button"
          type="button"
          aria-label="Search apps"
          aria-expanded={props.searchOpen}
          aria-keyshortcuts="Control+K Meta+K"
          ref={props.searchRef}
          onClick={() => {
            setPanel(null);
            props.toggleSpotlight();
          }}
        >
          <span className="os-icon i-lucide:search" aria-hidden="true" />
        </button>
        <button
          className="os-topbar-button"
          type="button"
          aria-label="Settings"
          aria-expanded={panel === "settings"}
          ref={settingsRef}
          onClick={() => togglePanel("settings")}
        >
          <span className="os-icon i-lucide:settings-2" aria-hidden="true" />
        </button>
        <time
          className="os-clock"
          dateTime={date.toISOString()}
          title={format(date, "eee MMM d")}
        >
          {format(date, "HH:mm")}
        </time>
      </div>
      {panel && (
        <div className={`os-popover os-popover-${panel}`} ref={panelRef}>
          <SystemPanel
            panel={panel}
            playing={audioState.playing}
            toggleAudio={controls.toggle}
            lock={sessionAction(props.lock)}
            sleep={sessionAction(props.sleep)}
            restart={sessionAction(props.restart)}
            shutDown={sessionAction(props.shutDown)}
          />
        </div>
      )}
    </header>
  );
}
