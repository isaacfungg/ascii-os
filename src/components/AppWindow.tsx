import React from "react";
import { Rnd } from "react-rnd";
import { appBarHeight } from "~/utils";
import type { WindowBounds, WindowRecord } from "~/stores/slices/windows";

const FullIcon = ({ size }: { size: number }) => (
  <svg
    className="icon"
    viewBox="0 0 13 13"
    width={size}
    height={size}
    xmlns="http://www.w3.org/2000/svg"
    fillRule="evenodd"
    clipRule="evenodd"
    strokeLinejoin="round"
    strokeMiterlimit={2}
  >
    <path d="M9.26 12.03L.006 2.73v9.3H9.26zM2.735.012l9.3 9.3v-9.3h-9.3z" />
  </svg>
);

const ExitFullIcon = ({ size }: { size: number }) => (
  <svg
    className="icon"
    viewBox="0 0 19 19"
    width={size}
    height={size}
    xmlns="http://www.w3.org/2000/svg"
    fillRule="evenodd"
    clipRule="evenodd"
    strokeLinejoin="round"
    strokeMiterlimit={2}
  >
    <path d="M18.373 9.23L9.75.606V9.23h8.624zM.6 9.742l8.623 8.624V9.742H.599z" />
  </svg>
);

interface TrafficProps {
  max: boolean;
  disableMax: boolean;
  toggleMax: () => void;
  minimize: () => void;
  close: () => void;
}

interface WindowProps {
  record: WindowRecord;
  bounds: WindowBounds;
  title: string;
  minWidth?: number;
  minHeight?: number;
  z: number;
  children: React.ReactElement;
}

const TrafficLights = ({ close, disableMax, max, toggleMax, minimize }: TrafficProps) => (
  <div className="traffic-lights flex flex-row absolute left-0 space-x-2 pl-2 mt-1.5">
    <button
      aria-label="Close window"
      className="window-btn bg-red-500 dark:bg-red-400"
      onClick={close}
    >
      <span className="icon i-gg:close text-[9px]" />
    </button>
    <button
      aria-label="Minimize window"
      className={`window-btn ${max ? "bg-c-400" : "bg-yellow-500 dark:bg-yellow-400"}`}
      onClick={minimize}
      disabled={max}
    >
      <span className={`icon i-fe:minus text-[10px] ${max ? "invisible" : ""}`} />
    </button>
    <button
      aria-label={max ? "Restore window" : "Maximize window"}
      className={`window-btn ${
        disableMax ? "bg-c-400" : "bg-green-500 dark:bg-green-400"
      }`}
      onClick={toggleMax}
      disabled={disableMax}
    >
      {!disableMax && (max ? <ExitFullIcon size={9} /> : <FullIcon size={6} />)}
    </button>
  </div>
);

export default function AppWindow({
  record,
  bounds,
  title,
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
      cancel=".traffic-lights"
      disableDragging={max || minimized}
      enableResizing={!max && !minimized}
      lockAspectRatio={aspectRatio}
      lockAspectRatioExtraHeight={aspectRatio ? appBarHeight : undefined}
      style={{ zIndex: z }}
      onPointerDown={focus}
      onFocus={focus}
      aria-hidden={minimized || undefined}
      className={`overflow-hidden shadow-lg shadow-black/30 ${
        max ? "rounded-none" : "rounded-lg border border-gray-500/30"
      } ${minimized ? "invisible opacity-0" : ""}`}
      id={id}
      data-app-id={appId}
    >
      <div
        className="window-bar relative h-6 text-center bg-c-200"
        onDoubleClick={(event) => {
          if (!disableMax && !(event.target as HTMLElement).closest(".traffic-lights")) {
            toggleMax();
          }
        }}
      >
        <TrafficLights
          max={max}
          disableMax={disableMax}
          toggleMax={toggleMax}
          minimize={() => useStore.getState().minimizeWindow(id)}
          close={() => useStore.getState().closeWindow(id)}
        />
        <span className="font-semibold text-c-700">{title}</span>
      </div>
      <div className="innner-window w-full overflow-y-hidden">
        {React.cloneElement(children, { width })}
      </div>
    </Rnd>
  );
}
