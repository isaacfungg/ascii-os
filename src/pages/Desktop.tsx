import NekoDevice from "~/pet/NekoDevice";
import { useNekoVisibility } from "~/pet/visibility";
import { MusicPlaybackProvider } from "~/shell/MusicPlayback";
import { useVisualPreferences } from "~/shell/animation-preferences";
import type { CSSProperties } from "react";
import { useShallow } from "zustand/react/shallow";
import AppContent from "~/apps/AppContent";
import { launchApplication } from "~/apps/launch-application";
import { applications, getApplication } from "~/apps/registry";
import AsciiWallpaper from "~/shell/AsciiWallpaper";
import BlackHole from "~/shell/BlackHole";
import UfoEncounter, { type NekoAbduction } from "~/shell/UfoEncounter";
import { getWindowBounds } from "~/stores/slices/windows";
import { appBarHeight, desktopBarHeight } from "~/utils";
import type { SessionActions } from "~/types";

interface DesktopProps extends SessionActions {
  restartFromBlackHole: () => void;
}

export default function Desktop(props: DesktopProps) {
  return (
    <MusicPlaybackProvider>
      <DesktopShell {...props} />
    </MusicPlaybackProvider>
  );
}

function DesktopShell(props: DesktopProps) {
  const showPet = useNekoVisibility((state) => state.visible);
  const wallpaper = useVisualPreferences((state) => state.wallpaper);
  const desktopEffects = useVisualPreferences((state) => state.desktopEffects);
  const [spotlight, setSpotlight] = useState(false);
  const [blackHole, setBlackHole] = useState<{ x: number; y: number }>();
  const [abduction, setAbduction] = useState<NekoAbduction>();
  const planetClicks = useRef(0);
  const inspectPlanet = useCallback(
    (center: { x: number; y: number }) => {
      if (blackHole || abduction) return;
      planetClicks.current++;
      if (planetClicks.current === 5) {
        planetClicks.current = 0;
        setBlackHole(center);
      }
    },
    [blackHole, abduction]
  );
  const desktopRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLButtonElement>(null);
  const inspectCoveredPlanet = () =>
    desktopRef.current?.querySelector<HTMLButtonElement>(".os-planet-trigger")?.click();
  const { winWidth, winHeight } = useWindowSize();
  const uiScale = useVisualPreferences((state) => state.uiScale);
  const mobile =
    winWidth < 640 || matchMedia("(pointer: coarse) and (hover: none)").matches;
  const scale = mobile ? 1 : uiScale / 100;
  const width = winWidth / scale;
  const height = winHeight / scale;
  const { brightness, dockSize, windows, windowOrder, activeWindowId, windowWorkspace } =
    useStore(
      useShallow(
        ({
          brightness,
          dockSize,
          windows,
          windowOrder,
          activeWindowId,
          windowWorkspace
        }) => ({
          brightness,
          dockSize,
          windows,
          windowOrder,
          activeWindowId,
          windowWorkspace
        })
      )
    );

  useLayoutEffect(() => {
    useStore.getState().setWindowWorkspace({
      width,
      height,
      top: desktopBarHeight,
      bottom: dockSize + 20
    });
  }, [width, height, dockSize]);

  useEffect(() => {
    for (const app of applications) {
      if (app.kind === "window" && app.startup) launchApplication(app.id);
    }
    return () => {
      const { resetWindows, setLaunchpadOpen } = useStore.getState();
      useNekoVisibility.setState({ visible: false });
      resetWindows();
      setLaunchpadOpen(false);
    };
  }, []);

  const activeWindow = activeWindowId ? windows[activeWindowId] : undefined;
  const currentTitle = activeWindow
    ? getApplication(activeWindow.appId)?.title
    : undefined;
  const hideDockAndTopbar = activeWindow?.mode === "maximized";
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        !document.querySelector(".black-hole-event") &&
        !event.defaultPrevented &&
        !event.isComposing &&
        !useStore.getState().launchpadOpen &&
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        if (!event.repeat) setSpotlight((open) => !open);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <main
      ref={desktopRef}
      className="os-shell os-desktop"
      style={
        {
          zoom: scale,
          width,
          height,
          "--os-topbar-height": `${desktopBarHeight}px`,
          "--os-window-bar-height": `${appBarHeight}px`,
          "--os-dock-space": `${dockSize + 20}px`,
          filter: `brightness(${0.4 + brightness * 0.0075})`
        } as CSSProperties
      }
    >
      <AsciiWallpaper
        width={width}
        height={height}
        interactive
        showPlanet={wallpaper === "orbit"}
        onPlanetClick={inspectPlanet}
        suspendEffects={Boolean(blackHole)}
        occluded={hideDockAndTopbar}
      />
      <TopBar
        {...props}
        title={currentTitle ?? "Desktop"}
        inspectPlanet={mobile && wallpaper === "orbit" ? inspectCoveredPlanet : undefined}
        searchRef={searchRef}
        searchOpen={spotlight}
        hide={hideDockAndTopbar}
        toggleSpotlight={() => setSpotlight((open) => !open)}
      />

      <NekoDevice
        scale={scale}
        hidden={hideDockAndTopbar || !showPet}
        abduction={abduction}
        suspendEscape={Boolean(blackHole)}
      />
      <UfoEncounter
        scale={scale}
        enabled={desktopEffects && !hideDockAndTopbar && !blackHole}
        onAbduction={setAbduction}
      />

      {/* Desktop Apps */}
      <div className="absolute inset-0 z-10 os-window-plane">
        {Object.values(windows).map((record) => {
          const app = getApplication(record.appId);
          if (app?.kind !== "window") return null;
          const bounds = getWindowBounds(record, windowWorkspace);
          return (
            <AppWindow
              key={record.id}
              record={record}
              title={app.title}
              active={record.id === activeWindowId}
              bounds={bounds}
              scale={scale}
              z={windowOrder.indexOf(record.id) + 2}
              minWidth={app.defaults.minWidth}
              minHeight={app.defaults.minHeight}
            >
              <AppContent id={app.id} />
            </AppWindow>
          );
        })}
      </div>

      {spotlight && <Spotlight onClose={() => setSpotlight(false)} btnRef={searchRef} />}
      <Launchpad />
      <Dock hide={hideDockAndTopbar} />
      {blackHole && (
        <BlackHole origin={blackHole} onComplete={props.restartFromBlackHole} />
      )}
    </main>
  );
}
