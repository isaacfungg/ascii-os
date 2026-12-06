import type { ReactNode } from "react";
import { Rnd } from "react-rnd";
import { appBarHeight } from "~/utils";
import type { WindowBounds, WindowRecord } from "~/stores/slices/windows";

interface WindowProps {
  record: WindowRecord;
  bounds: WindowBounds;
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
  title,
  active,
  minWidth,
  minHeight,
  z,
  children
}: WindowProps) {
  const { id, appId, mode, aspectRatio } = record;
  const { x, y, width, height } = bounds;
  const max = mode === "maximized";
  const minimized = mode === "minimized";
  const disableMax = aspectRatio !== undefined;
  const toggleMax = () => {
    const { maximizeWindow, restoreWindow } = useStore.getState();
    if (max) restoreWindow(id);
    else maximizeWindow(id);
  };
  const focus = () => useStore.getState().focusWindow(id);

  return (
    <Rnd
      bounds="parent"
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
      onFocus={focus}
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
        <span className="os-window-title">{title}</span>
        <div className="os-window-controls">
          <button
            type="button"
            aria-label="Minimize window"
            disabled={max}
            onClick={() => useStore.getState().minimizeWindow(id)}
          >
            <span className="os-icon i-lucide:minus" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={max ? "Restore window" : "Maximize window"}
            disabled={disableMax}
            onClick={toggleMax}
          >
            <span
              className={`os-icon ${max ? "i-lucide:copy" : "i-lucide:square"}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            aria-label="Close window"
            onClick={() => useStore.getState().closeWindow(id)}
          >
            <span className="os-icon i-lucide:x" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="os-window-content">{children}</div>
    </Rnd>
  );
}
