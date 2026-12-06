import React from "react";
import { useShallow } from "zustand/react/shallow";
import AppContent from "~/apps/AppContent";
import { launchApplication } from "~/apps/launch-application";
import { applications, getApplication } from "~/apps/registry";
import { wallpapers } from "~/configs";
import { getWindowBounds } from "~/stores/slices/windows";
import { minMarginY } from "~/utils";
import type { MacActions } from "~/types";

export default function Desktop(props: MacActions) {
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
    for (const app of applications) {
      if (app.kind === "window" && app.startup) launchApplication(app.id);
    }
    return () => {
      const { resetWindows, setLaunchpadOpen } = useStore.getState();
      resetWindows();
      setLaunchpadOpen(false);
    };
  }, []);

  const activeWindow = activeWindowId ? windows[activeWindowId] : undefined;
  const currentTitle = activeWindow
    ? getApplication(activeWindow.appId)?.title
    : undefined;
  const hideDockAndTopbar = activeWindow?.mode === "maximized";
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
          const app = getApplication(record.appId);
          if (app?.kind !== "window") return null;
          const bounds = getWindowBounds(record, windowWorkspace);
          return (
            <AppWindow
              key={record.id}
              record={record}
              title={app.title}
              bounds={bounds}
              z={windowOrder.indexOf(record.id) + 2}
              minWidth={app.defaults.minWidth}
              minHeight={app.defaults.minHeight}
            >
              <AppContent id={app.id} width={bounds.width} />
            </AppWindow>
          );
        })}
      </div>

      {/* Spotlight */}
      {spotlight && spotlightBtnRef && (
        <Spotlight toggleSpotlight={toggleSpotlight} btnRef={spotlightBtnRef} />
      )}

      {/* Launchpad */}
      <Launchpad />

      {/* Dock */}
      <Dock hide={hideDockAndTopbar} />
    </div>
  );
}
