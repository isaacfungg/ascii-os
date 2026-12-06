import React from "react";
import useRaf from "@rooks/use-raf";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue
} from "framer-motion";

import { launchApplication, launchApplicationLink } from "~/apps/launch-application";
import type { Application } from "~/apps/registry";

// Hover effect is adopted from https://github.com/PuruVJ/macos-web/blob/main/src/components/dock/DockItem.tsx

const useDockHoverAnimation = (
  mouseX: MotionValue,
  ref: React.RefObject<HTMLImageElement>,
  dockSize: number,
  dockMag: number
) => {
  const distanceLimit = dockSize * 6;
  const distanceInput = [
    -distanceLimit,
    -distanceLimit / (dockMag * 0.65),
    -distanceLimit / (dockMag * 0.85),
    0,
    distanceLimit / (dockMag * 0.85),
    distanceLimit / (dockMag * 0.65),
    distanceLimit
  ];
  const widthOutput = [
    dockSize,
    dockSize * (dockMag * 0.55),
    dockSize * (dockMag * 0.75),
    dockSize * dockMag,
    dockSize * (dockMag * 0.75),
    dockSize * (dockMag * 0.55),
    dockSize
  ];
  const beyondTheDistanceLimit = distanceLimit + 1;

  const distance = useMotionValue(beyondTheDistanceLimit);
  const widthPX = useSpring(useTransform(distance, distanceInput, widthOutput), {
    stiffness: 1700,
    damping: 90
  });

  const width = useTransform(widthPX, (width) => `${width / 16}rem`);

  useRaf(() => {
    const el = ref.current;
    const mouseXVal = mouseX.get();
    if (el && mouseXVal !== null) {
      const rect = el.getBoundingClientRect();
      const imgCenterX = rect.left + rect.width / 2;
      // difference between the x coordinate value of the mouse pointer
      // and the img center x coordinate value
      const distanceDelta = mouseXVal - imgCenterX;
      distance.set(distanceDelta);
      return;
    }

    distance.set(beyondTheDistanceLimit);
  }, true);

  return { width, widthPX };
};

interface DockItemProps {
  app: Application;
  mouseX: MotionValue;
  isOpen: boolean;
  dockSize: number;
  dockMag: number;
}

export default function DockItem({
  app,
  mouseX,
  isOpen,
  dockSize,
  dockMag
}: DockItemProps) {
  const { id, title, icon } = app;
  const imgRef = useRef<HTMLImageElement>(null);
  const { width } = useDockHoverAnimation(mouseX, imgRef, dockSize, dockMag);
  const { winWidth } = useWindowSize();

  const image = (
    <motion.img
      ref={imgRef}
      src={icon}
      alt={title}
      title={title}
      draggable={false}
      style={winWidth < 640 ? {} : { width, willChange: "width" }}
    />
  );

  return (
    <li id={`dock-${id}`} className="relative flex flex-col justify-end mb-1">
      <p
        className="tooltip absolute inset-x-0 mx-auto w-max rounded-md bg-c-300/80"
        p="x-3 y-1"
        text="sm c-black"
      >
        {title}
      </p>
      {app.kind === "external" ? (
        <a
          href={app.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => launchApplicationLink(event, id)}
        >
          {image}
        </a>
      ) : (
        <button type="button" onClick={() => launchApplication(id, "toggle")}>
          {image}
        </button>
      )}
      <div
        className={`size-1 mx-auto rounded-full bg-c-800 ${isOpen ? "" : "invisible"}`}
      />
    </li>
  );
}
