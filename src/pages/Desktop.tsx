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
import { getWindowBounds } from "~/stores/slices/windows";
import { appBarHeight, desktopBarHeight } from "~/utils";
import type { SessionActions } from "~/types";

export default function Desktop(props: SessionActions) {
  return (
    <MusicPlaybackProvider>
      <DesktopShell {...props} />
    </MusicPlaybackProvider>
  );
}

function DesktopShell(props: SessionActions) {
  const showPet = useNekoVisibility((state) => state.visible);
  const wallpaper = useVisualPreferences((state) => state.wallpaper);
  const [spotlight, setSpotlight] = useState(false);
  const searchRef = useRef<HTMLButtonElement>(null);
  const { winWidth, winHeight } = useWindowSize();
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
      width: winWidth,
      height: winHeight,
      top: desktopBarHeight,
      bottom: dockSize + 20
    });
  }, [winWidth, winHeight, dockSize]);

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
      className="os-shell os-desktop"
      style={
        {
          "--os-topbar-height": `${desktopBarHeight}px`,
          "--os-window-bar-height": `${appBarHeight}px`,
          "--os-dock-space": `${dockSize + 20}px`,
          filter: `brightness(${0.4 + brightness * 0.0075})`
        } as CSSProperties
      }
    >
      <AsciiWallpaper
        width={winWidth}
        height={winHeight}
        interactive
        showPlanet={wallpaper === "orbit"}
      />
      <TopBar
        {...props}
        title={currentTitle ?? "Desktop"}
        searchRef={searchRef}
        searchOpen={spotlight}
        hide={hideDockAndTopbar}
        toggleSpotlight={() => setSpotlight((open) => !open)}
      />

      <NekoDevice hidden={hideDockAndTopbar || !showPet} />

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
    </main>
  );
}
