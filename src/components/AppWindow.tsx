import { focusWindowAfterRender, rememberWindowFocus } from "~/shell/window-focus";
import { WindowCloseGuard, type CloseGuard } from "~/shell/window-close";
import { ApplicationIcon } from "~/components/ApplicationIcon";
import { getApplication } from "~/apps/registry";
import { BracketButton } from "~/shell/AsciiUI";
import WindowHatch from "~/shell/WindowHatch";
import type { FocusEvent, ReactNode } from "react";
import { Rnd } from "react-rnd";
import { appBarHeight } from "~/utils";
import type { WindowBounds, WindowRecord } from "~/stores/slices/windows";

interface WindowProps {
  record: WindowRecord;
  bounds: WindowBounds;
  scale: number;
  title: string;
  active: boolean;
  minWidth?: number;
  minHeight?: number;
  z: number;
  children: ReactNode;
}

export default function AppWindow({
  record,
  bounds,
  scale,
  title,
  active,
  minWidth,
  minHeight,
  z,
  children
}: WindowProps) {
  const { id, appId, mode, aspectRatio } = record;
  const { x, y, width, height } = bounds;
  const icon = getApplication(appId)?.icon;
  const max = mode === "maximized";
  const minimized = mode === "minimized";
  const disableMax = aspectRatio !== undefined;
  const toggleMax = () => {
    const { maximizeWindow, restoreWindow } = useStore.getState();
    if (max) restoreWindow(id);
    else maximizeWindow(id);
  };
  const guard = useRef<CloseGuard | null>(null);
  const dismiss = (action: "closeWindow" | "minimizeWindow") => {
    const ownsFocus = document.getElementById(id)?.contains(document.activeElement);
    useStore.getState()[action](id);
    if (ownsFocus)
      focusWindowAfterRender(useStore.getState().activeWindowId, `dock-${appId}`);
  };
  const close = () => dismiss("closeWindow");
  const focus = () => useStore.getState().focusWindow(id);

  return (
    <Rnd
      bounds="parent"
      scale={scale}
      size={{ width, height }}
      position={{ x, y }}
      onDragStop={(_event, position) => {
        useStore.getState().moveWindow(id, { x: position.x, y: position.y });
      }}
      onResizeStop={(_event, _direction, element, _delta, position) => {
        useStore.getState().resizeWindow(id, {
          ...position,
          width: element.offsetWidth,
          height: element.offsetHeight
        });
      }}
      minWidth={Math.min(minWidth ?? 200, width)}
      minHeight={Math.min(minHeight ?? 150, height)}
      dragHandleClassName="window-bar"
      cancel=".os-window-controls"
      disableDragging={max || minimized}
      enableResizing={!max && !minimized}
      lockAspectRatio={aspectRatio}
      lockAspectRatioExtraHeight={aspectRatio ? appBarHeight : undefined}
      style={{ zIndex: z }}
      onPointerDown={focus}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        rememberWindowFocus(event.currentTarget, event.target);
        focus();
      }}
      aria-hidden={minimized || undefined}
      className={`os-window ${active ? "os-window-active" : ""} ${max ? "os-window-maximized" : ""} ${minimized ? "os-window-minimized" : ""}`}
      id={id}
      tabIndex={-1}
      role="region"
      aria-label={title}
      data-app-id={appId}
    >
      <div
        className="window-bar os-window-bar"
        onDoubleClick={(event) => {
          if (
            !disableMax &&
            !(event.target as HTMLElement).closest(".os-window-controls")
          ) {
            toggleMax();
          }
        }}
      >
        <span className="os-window-title">
          {icon && <ApplicationIcon name={icon} />}
          <span>{title}</span>
        </span>
        <WindowHatch />
        <div className="os-window-controls">
          <BracketButton
            aria-label="Minimize window"
            disabled={max}
            onClick={() => dismiss("minimizeWindow")}
          >
            <span aria-hidden="true">−</span>
          </BracketButton>
          <BracketButton
            aria-label={max ? "Restore window" : "Maximize window"}
            disabled={disableMax}
            onClick={toggleMax}
          >
            <span aria-hidden="true">{max ? "▣" : "□"}</span>
          </BracketButton>
          <BracketButton
            aria-label="Close window"
            onClick={() => (guard.current ? guard.current(close) : close())}
          >
            <span aria-hidden="true">×</span>
          </BracketButton>
        </div>
      </div>
      <div className="os-window-content">
        <WindowCloseGuard.Provider value={guard}>{children}</WindowCloseGuard.Provider>
      </div>
    </Rnd>
  );
}
