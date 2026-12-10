import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { getDesktopScale, viewportToDesktop } from "./desktop-scale";
import { resolveInteractionMotion } from "./animation-mode";
import { useAnimationPreferences } from "./animation-preferences";
import BlackHoleArtwork from "./BlackHoleArtwork";
import { spiralPoint, viewportToLocal, type Point } from "./black-hole-path";
import "~/styles/black-hole.css";

const blackoutStart = 6200;
const blackout = 1750;
const sequence = blackoutStart + blackout;

const centerOf = (target: Element): Point => {
  const { left, top, width, height } = target.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

function pull(target: HTMLElement, center: Point, index: number, dockFrame = false) {
  const start = centerOf(target);
  const style = getComputedStyle(target);
  const base = style.transform === "none" ? "" : style.transform;
  const [originX, originY] = style.transformOrigin.split(" ").map(parseFloat);
  const pivotX = target.offsetWidth / 2 - originX;
  const pivotY = target.offsetHeight / 2 - originY;

  // Sample the rendered axes so transforms and nested offsets are included.
  const original = target.style.transform;
  const sample = (x: number, y: number) => {
    target.style.transform = `${base} translate(${x}px, ${y}px)`;
    const point = centerOf(target);
    return { x: (point.x - start.x) / 16, y: (point.y - start.y) / 16 };
  };
  const horizontal = sample(16, 0);
  const vertical = sample(0, 16);
  target.style.transform = original;

  const sign = index % 2 === 0 ? 1 : -1;
  const distance = Math.hypot(center.x - start.x, center.y - start.y);
  const isWindow = target.classList.contains("os-window");
  const delay = dockFrame
    ? 3750
    : (isWindow ? 800 : 1300) + Math.min(distance, 800) + (index % 9) * 95;
  const duration = (dockFrame ? 5750 : 5000 + (index % 7) * 94) - delay;

  const frames = Array.from({ length: 37 }, (_, step): Keyframe => {
    const t = step / 36;
    const point = spiralPoint(start, center, t, sign);
    const shake = isWindow && t < 0.3 ? Math.sin(t * 76) * t * (1 - t / 0.3) * 35 : 0;
    const move = viewportToLocal(
      { x: point.x - start.x + shake, y: point.y - start.y - shake / 2 },
      horizontal,
      vertical
    );
    const scale = 1 - 0.993 * t ** 2.1;
    const stretch = isWindow ? 1 - 0.28 * Math.sin(t * Math.PI) * t : 1;
    return {
      offset: t,
      transform: `${base} translate(${move.x}px,${move.y}px) translate(${pivotX}px,${pivotY}px) rotate(${sign * 155 * t ** 2}deg) scale(${scale},${scale * stretch}) translate(${-pivotX}px,${-pivotY}px)`,
      opacity: 1,
      visibility: step === 36 ? "hidden" : "visible"
    };
  });
  return target.animate(frames, { delay, duration, fill: "forwards" });
}

export default function BlackHole({
  origin,
  onComplete
}: {
  origin: { x: number; y: number };
  onComplete: () => void;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const artworkLayer = useRef<HTMLDivElement>(null);
  const dockFrame = useRef<HTMLDivElement>(null);
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useLayoutEffect(() => {
    const layer = marker.current;
    const desktop = layer?.closest<HTMLElement>(".os-desktop");
    const artwork = artworkLayer.current;
    if (!layer || !desktop || !artwork) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const shouldReduce = () =>
      resolveInteractionMotion(
        useAnimationPreferences.getState().preference,
        motion.matches
      ) === "off";
    const quiet = shouldReduce();
    const layerBox = layer.getBoundingClientRect();
    const scale = getDesktopScale(layer);
    const center = { x: origin.x, y: origin.y };
    const local = viewportToDesktop(center, layerBox, scale);
    artwork.style.setProperty("--hole-x", `${local.x}px`);
    artwork.style.setProperty("--hole-y", `${local.y}px`);
    const dock = desktop.querySelector(".os-dock")?.getBoundingClientRect();
    const frame = dockFrame.current;
    if (dock && frame) {
      Object.assign(frame.style, {
        left: `${(dock.left - layerBox.left) / scale}px`,
        top: `${(dock.top - layerBox.top) / scale}px`,
        width: `${dock.width / scale}px`,
        height: `${dock.height / scale}px`
      });
    }
    desktop.dataset.blackHole = quiet ? "quiet" : "active";

    const surfaces = Array.from(
      desktop.querySelectorAll<HTMLElement>(
        ".os-window-plane, .os-dock, .os-topbar, .os-launchpad, .os-search, .neko-workspace, .os-planet-trigger"
      )
    ).map((node) => ({ node, inert: node.inert }));
    for (const { node } of surfaces) node.inert = true;

    const actors = quiet
      ? []
      : Array.from(
          desktop.querySelectorAll<HTMLElement>(
            ".os-window:not(.os-window-minimized), .os-dock li, .os-topbar, .os-launchpad, .os-search, .neko-workspace:not([hidden]) .neko-drag-frame"
          )
        ).flatMap((element, index) =>
          typeof element.animate === "function" ? [pull(element, center, index)] : []
        );
    if (!quiet && frame && dock && typeof frame.animate === "function")
      actors.push(pull(frame, center, actors.length, true));
    const cover = quiet
      ? undefined
      : window.setTimeout(() => {
          desktop.dataset.blackHoleBlackout = "true";
        }, blackoutStart);
    let timer = window.setTimeout(() => complete.current(), quiet ? 1200 : sequence);
    const reduce = () => {
      if (!shouldReduce() || desktop.dataset.blackHole === "quiet") return;
      desktop.dataset.blackHole = "quiet";
      window.clearTimeout(cover);
      delete desktop.dataset.blackHoleBlackout;
      for (const actor of actors) actor.cancel();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => complete.current(), 1200);
    };
    motion.addEventListener("change", reduce);
    const unsubscribe = useAnimationPreferences.subscribe(reduce);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(cover);
      delete desktop.dataset.blackHoleBlackout;
      motion.removeEventListener("change", reduce);
      unsubscribe();
      delete desktop.dataset.blackHole;
      for (const actor of actors) actor.cancel();
      for (const { node, inert } of surfaces) node.inert = inert;
    };
  }, [origin]);

  return (
    <>
      <div className="black-hole-artwork-layer" ref={artworkLayer} aria-hidden="true">
        <BlackHoleArtwork />
        <span className="black-hole-point" />
      </div>
      <div className="black-hole-dock-frame" ref={dockFrame} aria-hidden="true" />
      <div
        className="black-hole-event"
        ref={marker}
        style={{ "--hole-blackout-start": `${blackoutStart}ms` } as CSSProperties}
      >
        <span className="black-hole-status" role="status">
          Gravitational anomaly detected. Restarting ASCII OS.
        </span>
        <div className="black-hole-outage" aria-hidden="true" />
      </div>
    </>
  );
}
