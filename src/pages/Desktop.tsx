import React from "react";
import { useShallow } from "zustand/react/shallow";
import { apps, wallpapers } from "~/configs";
import { getWindowBounds } from "~/stores/slices/windows";
import { minMarginY } from "~/utils";
import type { MacActions } from "~/types";

const appsById = new Map(apps.map((app) => [app.id, app]));

function openApp(appId: string) {
  const app = appsById.get(appId);
  if (!app?.desktop || !app.content) return;

  const { openWindow, windowWorkspace, dockSize } = useStore.getState();
  const width = app.width ?? 640;
  const height = app.height ?? 400;

  openWindow({
    appId,
    aspectRatio: app.aspectRatio,
    bounds: {
      width,
      height,
      x: (windowWorkspace.width - width) / 2 + (app.x ?? 0),
      y: (windowWorkspace.height - height - dockSize + minMarginY) / 2 + (app.y ?? 0)
    }
  });
}

export default function Desktop(props: MacActions) {
  const [showLaunchpad, setShowLaunchpad] = useState(false);
  const [spotlight, setSpotlight] = useState(false);
  const [spotlightBtnRef, setSpotlightBtnRef] =
    useState<React.RefObject<HTMLDivElement> | null>(null);
  const { winWidth, winHeight } = useWindowSize();
  const {
    dark,
    brightness,
    dockSize,
    windows,
    windowOrder,
    activeWindowId,
    windowWorkspace
  } = useStore(
    useShallow(
      ({
        dark,
        brightness,
        dockSize,
        windows,
        windowOrder,
        activeWindowId,
        windowWorkspace
      }) => ({
        dark,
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
      top: minMarginY,
      bottom: dockSize + 15
    });
  }, [winWidth, winHeight, dockSize]);

  useEffect(() => {
    for (const app of apps) {
      if (app.show) openApp(app.id);
    }
    return useStore.getState().resetWindows;
  }, []);

  const activeWindow = activeWindowId ? windows[activeWindowId] : undefined;
  const currentTitle = activeWindow ? appsById.get(activeWindow.appId)?.title : undefined;
  const hideDockAndTopbar = activeWindow?.mode === "maximized";
  const showApps = Object.fromEntries(
    Object.values(windows).map((record) => [record.appId, true])
  );

  const toggleLaunchpad = (target: boolean): void => {
    const element = document.querySelector<HTMLElement>("#launchpad");
    if (element) {
      element.style.transform = target ? "scale(1)" : "scale(1.1)";
      element.style.transition = target ? "ease-in 0.2s" : "ease-out 0.2s";
    }
    setShowLaunchpad(target);
  };

  const toggleSpotlight = (): void => setSpotlight((visible) => !visible);

  return (
    <div
      className="size-full overflow-clip bg-center bg-cover"
      style={{
        backgroundImage: `url(${dark ? wallpapers.night : wallpapers.day})`,
        filter: `brightness( ${brightness * 0.7 + 50}% )`
      }}
    >
      {/* Top Menu Bar */}
      <TopBar
        title={currentTitle ?? "Finder"}
        setLogin={props.setLogin}
        shutMac={props.shutMac}
        sleepMac={props.sleepMac}
        restartMac={props.restartMac}
        toggleSpotlight={toggleSpotlight}
        hide={hideDockAndTopbar}
        setSpotlightBtnRef={setSpotlightBtnRef}
      />

      {/* Desktop Apps */}
      <div className="absolute inset-0 z-10">
        {Object.values(windows).map((record) => {
          const app = appsById.get(record.appId);
          if (!app?.content) return null;
          return (
            <AppWindow
              key={record.id}
              record={record}
              title={app.title}
              bounds={getWindowBounds(record, windowWorkspace)}
              z={windowOrder.indexOf(record.id) + 2}
              minWidth={app.minWidth}
              minHeight={app.minHeight}
            >
              {app.content}
            </AppWindow>
          );
        })}
      </div>

      {/* Spotlight */}
      {spotlight && spotlightBtnRef && (
        <Spotlight
          openApp={openApp}
          toggleLaunchpad={toggleLaunchpad}
          toggleSpotlight={toggleSpotlight}
          btnRef={spotlightBtnRef}
        />
      )}

      {/* Launchpad */}
      <Launchpad show={showLaunchpad} toggleLaunchpad={toggleLaunchpad} />

      {/* Dock */}
      <Dock
        open={openApp}
        showApps={showApps}
        showLaunchpad={showLaunchpad}
        toggleLaunchpad={toggleLaunchpad}
        hide={hideDockAndTopbar}
      />
    </div>
  );
}
