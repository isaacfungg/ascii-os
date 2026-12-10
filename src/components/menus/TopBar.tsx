import { AsciiIndicator, AsciiStatus } from "~/shell/AsciiUI";
import { isFullScreen } from "~/utils";
import { useMusicPlayback } from "~/shell/MusicPlayback";
import type { RefObject } from "react";
import type { SessionActions } from "~/types";
import type { ShellPanel } from "./SystemPanel";

const clockTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});
const clockDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric"
});

function Clock() {
  const [date, setDate] = useState(() => new Date());
  useInterval(() => setDate(new Date()), 30_000);
  return (
    <time
      className="os-clock"
      dateTime={date.toISOString()}
      title={clockDate.format(date)}
    >
      <AsciiStatus>{clockTime.format(date)}</AsciiStatus>
    </time>
  );
}

interface TopBarProps extends SessionActions {
  title: string;
  searchRef: RefObject<HTMLButtonElement>;
  searchOpen: boolean;
  hide: boolean;
  toggleSpotlight: () => void;
  inspectPlanet?: () => void;
}

export default function TopBar(props: TopBarProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const systemRef = useRef<HTMLButtonElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);
  const networkRef = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<ShellPanel | null>(null);
  const wifi = useStore((state) => state.wifi);
  const audio = useMusicPlayback();
  const panelTriggers = useMemo(() => [systemRef, settingsRef, networkRef], []);

  useClickOutside(panelRef, () => setPanel(null), panelTriggers, panel !== null);

  useEffect(() => {
    const sync = () => useStore.getState().setFullscreen(isFullScreen());
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const togglePanel = (target: ShellPanel) =>
    setPanel((current) => (current === target ? null : target));

  const sessionAction = (action: () => void) => () => {
    audio.pause();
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
          <span className="ascii-prompt" aria-hidden="true">
            &gt;
            <AsciiIndicator glyph="_" variant="pulse" delay={750} />
          </span>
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
        <Clock />
      </div>
      {panel && (
        <div className={`os-popover os-popover-${panel}`} ref={panelRef}>
          <SystemPanel
            panel={panel}
            playing={audio.playing}
            toggleAudio={audio.toggle}
            inspectPlanet={props.inspectPlanet}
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
