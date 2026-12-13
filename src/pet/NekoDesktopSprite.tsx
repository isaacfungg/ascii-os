import {
  useLayoutEffect,
  useRef,
  type MouseEventHandler,
  type PointerEventHandler,
  type ReactNode
} from "react";
import { createNekoCharacterTheft } from "./NekoCharacterTheft";
import { resolveInteractionMotion } from "~/shell/animation-mode";
import { useAnimationPreferences } from "~/shell/animation-preferences";

import {
  clipDesktopSurface,
  dropInsideWindow,
  dropToSurface,
  landingBelow,
  type DesktopClip,
  nearestSurfaceAngle,
  planDesktopRoute,
  projectToSurface,
  surfaceFacing,
  type DesktopPoint as Point,
  type DesktopStep,
  type DesktopSurface
} from "./desktop-path";

const spriteSize = 64;
const spriteHalf = spriteSize / 2;

// The SVG paws sit at the center line plus 26px in the 64px sprite.
const spriteFootOffset = 26;
const spriteScale = (spriteSize * 0.98) / 24;

function clampToScreen({ x, y }: Point): Point {
  return {
    x: Math.max(1, Math.min(innerWidth - 1, x)),
    y: Math.max(1, Math.min(innerHeight - 1, y))
  };
}

const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function rectangleSurfaces(
  id: string,
  from: Point,
  to: Point,
  inward: boolean,
  rest = false
): DesktopSurface[] {
  const topLeft = from;
  const topRight = { x: to.x, y: from.y };
  const bottomLeft = { x: from.x, y: to.y };
  const bottomRight = to;
  return [
    {
      id: `${id}-top`,
      from: topLeft,
      to: topRight,
      kind: "platform",
      angle: inward ? 180 : 0,
      rest
    },
    {
      id: `${id}-left`,
      from: topLeft,
      to: bottomLeft,
      kind: "wall",
      angle: inward ? 90 : 270
    },
    {
      id: `${id}-right`,
      from: topRight,
      to: bottomRight,
      kind: "wall",
      angle: inward ? 270 : 90
    },
    {
      id: `${id}-bottom`,
      from: bottomLeft,
      to: bottomRight,
      kind: "platform",
      angle: inward ? 0 : 180
    }
  ];
}

const illustrationSelector = "img, figure, pre.ascii-illustration, canvas, svg[role=img]";
const textBoxSelector = "textarea, input[type=text], [role=textbox]";

const panelSelector = [
  illustrationSelector,
  textBoxSelector,
  ".ascii-panel",
  ".ascii-art-frame",
  ".projects-card",
  ".portfolio-portrait",
  ".portfolio-resume-preview",
  ".arcade-preview",
  ".arcade-stage",
  ".arcade-help",
  ".safari-favorite",
  "[data-neko-platform]",
  '[class*="-panel"]',
  '[class*="-card"]',
  '[class*="-box"]',
  '[class*="-preview"]',
  '[class*="-tile"]'
].join(",");

function intersect(
  clip: DesktopClip,
  rect: DesktopClip,
  clipX = true,
  clipY = true
): DesktopClip {
  return {
    left: clipX ? Math.max(clip.left, rect.left) : clip.left,
    right: clipX ? Math.min(clip.right, rect.right) : clip.right,
    top: clipY ? Math.max(clip.top, rect.top) : clip.top,
    bottom: clipY ? Math.min(clip.bottom, rect.bottom) : clip.bottom
  };
}

interface Interior {
  id: string;
  bounds: DesktopClip;
}

function inside(point: Point, box: DesktopClip) {
  return (
    point.x >= box.left &&
    point.x <= box.right &&
    point.y >= box.top &&
    point.y <= box.bottom
  );
}

function collectSurfaces(scale: number): {
  surfaces: DesktopSurface[];
  interiors: Interior[];
} {
  const min = clampToScreen({ x: 0, y: 0 });
  const max = clampToScreen({ x: innerWidth, y: innerHeight });
  const screen = { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  const surfaces = rectangleSurfaces("desktop", min, max, true);
  const interiors: Interior[] = [];
  const windows = Array.from(
    document.querySelectorAll<HTMLElement>(".os-window:not(.os-window-minimized)"),
    (element) => ({
      element,
      bounds: element.getBoundingClientRect(),
      z: Number(element.style.zIndex) || 0
    })
  )
    .filter(
      ({ bounds, element }) =>
        bounds.width &&
        bounds.height &&
        getComputedStyle(element).visibility === "visible"
    )
    .sort((a, b) => b.z - a.z);

  const asPoints = ({ left, top, right, bottom }: DesktopClip) =>
    [
      { x: left, y: top },
      { x: right, y: bottom }
    ] as const;

  const dock = document.querySelector(".os-dock:not(.os-chrome-hidden)");
  const dockBounds = dock?.getBoundingClientRect();
  if (dockBounds?.width && dockBounds.height) {
    const [perch] = rectangleSurfaces("dock", ...asPoints(dockBounds), false, true);
    surfaces.push(...clipDesktopSurface(perch, screen, []));
  }

  let panelCount = 0;
  windows.forEach(({ element, bounds }, index) => {
    const covered = windows.slice(0, index).map((window) => window.bounds);
    for (const edge of rectangleSurfaces(element.id, ...asPoints(bounds), false)) {
      surfaces.push(...clipDesktopSurface(edge, screen, covered));
    }

    const content = element.querySelector<HTMLElement>(".os-window-content");
    if (!content) return;
    const contentClip = intersect(screen, content.getBoundingClientRect());
    interiors.push({ id: element.id, bounds });
    // The scrollport is a continuous perimeter. A floor alone leaves Neko
    // stranded when the nearest panel is outside its jump range.
    if (
      contentClip.right <= contentClip.left ||
      contentClip.bottom - contentClip.top <= scale
    )
      return;
    const insideEdges = rectangleSurfaces(
      `${element.id}-interior`,
      { x: contentClip.left, y: contentClip.top },
      { x: contentClip.right, y: contentClip.bottom - scale },
      true
    );
    for (const edge of insideEdges) {
      surfaces.push(
        ...clipDesktopSurface(
          { ...edge, windowId: element.id, interior: true },
          contentClip,
          covered
        )
      );
    }
    if (panelCount >= 20) return;
    const ancestorClips = new Map<HTMLElement, DesktopClip>([[content, contentClip]]);
    const clipFor = (node: HTMLElement): DesktopClip => {
      const existing = ancestorClips.get(node);
      if (existing) return existing;
      const parentClip = node.parentElement ? clipFor(node.parentElement) : contentClip;
      const style = getComputedStyle(node);
      const clipX = style.overflowX !== "visible";
      const clipY = style.overflowY !== "visible";
      const clip =
        clipX || clipY
          ? intersect(parentClip, node.getBoundingClientRect(), clipX, clipY)
          : parentClip;
      ancestorClips.set(node, clip);
      return clip;
    };

    let windowPanels = 0;
    for (const [candidate, panel] of Array.from(
      content.querySelectorAll<HTMLElement>(panelSelector)
    ).entries()) {
      if (candidate >= 80 || windowPanels >= 8 || panelCount >= 20) break;
      const parent = panel.parentElement;
      if (!parent || panel.closest("[hidden], [inert], [aria-hidden=true]")) continue;
      const clip = clipFor(parent);
      const box = panel.getBoundingClientRect();
      const visible = intersect(clip, box);
      if (
        visible.right - visible.left < 30 * scale ||
        visible.bottom - visible.top < 18 * scale
      )
        continue;
      if (
        covered.some(
          (rect) =>
            rect.left <= visible.left &&
            rect.right >= visible.right &&
            rect.top <= visible.top &&
            rect.bottom >= visible.bottom
        )
      )
        continue;
      const style = getComputedStyle(panel);
      if (style.visibility !== "visible" || style.opacity === "0") continue;
      const edges = rectangleSurfaces(
        `${element.id}-panel-${candidate}`,
        ...asPoints(box),
        false
      );
      const borders = [
        style.borderTopWidth,
        style.borderLeftWidth,
        style.borderRightWidth,
        style.borderBottomWidth
      ];
      const semantic = panel.matches(`${illustrationSelector},${textBoxSelector}`);
      const tracks = edges.flatMap((edge, index) =>
        panel.hasAttribute("data-neko-platform") ||
        parseFloat(borders[index]) > 0 ||
        (semantic && index === 0)
          ? clipDesktopSurface(
              { ...edge, windowId: element.id, interior: true },
              clip,
              covered
            )
          : []
      );
      if (!tracks.length) continue;
      surfaces.push(...tracks);
      panelCount++;
      windowPanels++;
    }
  });

  return { surfaces, interiors };
}

const midpoint = ({ from, to }: DesktopSurface) => ({
  x: (from.x + to.x) / 2,
  y: (from.y + to.y) / 2
});

export function NekoRoaming({
  name,
  scale,
  origin,
  onReturn,
  onActivate,
  onPointerDown,
  held,
  recall,
  children
}: {
  name: string;
  scale: number;
  origin: Point;
  onReturn: () => void;
  onActivate?: MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  held?: Point;
  recall?: Point;
  children: ReactNode;
}) {
  const node = useRef<HTMLButtonElement>(null);
  const control = useRef<(held: Point | undefined, recall: Point | undefined) => void>();
  const inputs = useRef({ held, recall });
  const returnHome = useRef(onReturn);
  useLayoutEffect(() => {
    returnHome.current = onReturn;
  }, [onReturn]);
  useLayoutEffect(() => {
    inputs.current = { held, recall };
    control.current?.(held, recall);
  }, [held, recall]);
  const preference = useAnimationPreferences((state) => state.preference);

  useLayoutEffect(() => {
    const element = node.current;
    if (!element) return;
    const desktop = element.closest<HTMLElement>(".os-desktop");
    if (!desktop) return;
    const desktopRect = desktop.getBoundingClientRect();
    const halfSprite = spriteHalf * scale;
    const footOffset = spriteFootOffset * scale;
    const pawY = halfSprite + footOffset;
    const translateAt = (x: number, y: number) =>
      `${(x - desktopRect.left - halfSprite) / scale}px ${(y - desktopRect.top - pawY) / scale}px`;
    const putAt = (point: Point, angle: number) => {
      element.style.translate = translateAt(point.x, point.y);
      element.style.rotate = `${angle}deg`;
      element.toggleAttribute("data-ceiling", point.y <= 2);
    };
    const theft = createNekoCharacterTheft(desktop, scale);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => resolveInteractionMotion(preference, media.matches);
    let position = clampToScreen({ x: origin.x, y: origin.y + footOffset });
    let angle = 0;
    let traveled = 0;
    let cursor: Point | undefined;
    let { surfaces, interiors } = collectSurfaces(scale);
    let signature = JSON.stringify(surfaces);
    let insideWindow: string | undefined;
    let gagActive = false;
    let route: DesktopStep[] = [];
    let segment:
      | {
          from: Point;
          step: DesktopStep;
          started: number;
          duration: number;
          fromAngle: number;
          toAngle: number;
          turn: number;
        }
      | undefined;
    let pauseUntil = 0;
    let lastScan = 0;
    let trip = 0;
    let request = 0;
    let carrying = false;
    let recallTarget: Point | undefined;
    let recallAnimation: Animation | undefined;

    putAt(position, angle);
    element.focus({ preventScroll: true });

    const chooseRoute = () => {
      const usable = insideWindow
        ? surfaces.filter(
            (surface) => surface.windowId === insideWindow && surface.interior
          )
        : surfaces;
      const supported = usable.some(
        (surface) => length(position, projectToSurface(position, surface)) <= 2
      );
      if (!supported) {
        const support = landingBelow(usable, position);
        return support
          ? [
              {
                to: { x: position.x, y: support.from.y },
                gait: "fall",
                angle: support.angle
              } as const
            ]
          : [];
      }

      if (insideWindow) {
        const panels = usable.filter(
          ({ kind, id }) => kind === "platform" && id.includes("-panel-")
        );
        const choices = [
          ...panels,
          ...usable.filter(({ id }) => id.startsWith(`${insideWindow}-interior-`))
        ];
        for (let count = 0; count < choices.length; count++) {
          const destination = choices[trip++ % choices.length];
          const goal = midpoint(destination);
          const path = planDesktopRoute(usable, position, goal, destination.id);
          if (path.length) return path;
        }
        return [];
      }

      const dock = surfaces.find(({ id }) => id === "dock-top");
      const borders = surfaces.filter(
        ({ id }) => !id.startsWith("desktop-") && id !== "dock-top"
      );
      const panels = borders.filter(({ id }) => id.includes("-panel-"));
      const border = borders[Math.floor(trip / 7) % borders.length];
      const panel = panels[Math.floor(trip / 7) % panels.length];
      const ceiling = surfaces[0];
      const wall = surfaces[1 + (Math.floor(trip / 7) % 2)];
      const floor = surfaces[3];
      const passes = [dock, panel, border, undefined, wall, ceiling, floor];
      const destination = passes[trip % passes.length];
      const fallback = { x: trip % 2 ? floor.to.x : floor.from.x, y: floor.from.y };
      trip++;
      const point = destination ? midpoint(destination) : (cursor ?? fallback);
      return planDesktopRoute(surfaces, position, point, destination?.id);
    };

    const tick = (now: number) => {
      if (now - lastScan >= 220) {
        lastScan = now;
        const scene = collectSurfaces(scale);
        const next = JSON.stringify(scene.surfaces);
        if (next !== signature) {
          signature = next;
          const previousRail = surfaces.find(
            (surface) =>
              surface.interior &&
              surface.windowId === insideWindow &&
              length(position, projectToSurface(position, surface)) <= 2
          );
          ({ surfaces, interiors } = scene);
          if (previousRail) {
            const live = surfaces.find(({ id }) => id === previousRail.id);
            if (live) {
              position = projectToSurface(
                {
                  x: position.x + live.from.x - previousRail.from.x,
                  y: position.y + live.from.y - previousRail.from.y
                },
                live
              );
            }
          }
          const interior = interiors.find(({ id }) => id === insideWindow);
          if (!interior || !inside(position, interior.bounds)) insideWindow = undefined;
          route = [];
          segment = undefined;
          pauseUntil = 0;
          position = clampToScreen(position);
          putAt(position, angle);
        }
      }

      if (theft && (gagActive || !segment)) {
        const grounded = surfaces.some(
          (surface) =>
            surface.kind === "platform" &&
            surface.angle !== 180 &&
            (!insideWindow || (surface.windowId === insideWindow && surface.interior)) &&
            length(position, projectToSurface(position, surface)) <= 2
        );
        const target = theft.advance(
          now,
          { x: position.x, y: position.y - footOffset },
          grounded && Math.abs(angle % 360) < 1
        );
        if (target) {
          gagActive = true;
          element.dataset.gait = "jump";
          putAt({ x: target.x, y: target.y + footOffset }, 0);
          request = requestAnimationFrame(tick);
          return;
        }
        if (gagActive) {
          gagActive = false;
          putAt(position, angle);
        }
      }

      if (!segment && now >= pauseUntil) {
        delete element.dataset.sitting;
        if (!route.length) route = chooseRoute();
        const step = route.shift();
        if (step) {
          const distance = length(position, step.to);
          const pace = (motion() === "subtle" ? 88 : 137) * scale;
          const duration =
            step.gait === "fall"
              ? Math.max(150, Math.sqrt(distance / 0.0018))
              : step.gait === "jump"
                ? 320 + distance
                : step.gait === "settle"
                  ? 130
                  : Math.max(50, (distance / pace) * 1000);
          const onSurface = step.gait === "walk" || step.gait === "climb";
          const toAngle = nearestSurfaceAngle(angle, step.angle ?? angle);
          const turn = onSurface && Math.abs(toAngle - angle) > 1 ? 140 : 0;
          segment = {
            from: position,
            step,
            started: now,
            duration,
            fromAngle: angle,
            toAngle,
            turn
          };
          element.dataset.gait = turn ? "turn" : step.gait;
          const facing = surfaceFacing(position, step.to, toAngle);
          if (facing) element.dataset.facing = facing;
        } else {
          delete element.dataset.gait;
          pauseUntil = now + 380;
        }
      }

      if (segment) {
        const { from, step, started, duration, fromAngle, toAngle, turn } = segment;
        const t = Math.min(1, Math.max(0, (now - started - turn) / duration));
        const yPhase = step.gait === "fall" ? t ** 2 : t;
        const lift = step.gait === "jump" ? 28 * Math.sin(t * Math.PI) : 0;
        const turning = turn > 0 ? Math.min(1, (now - started) / turn) : t;
        const ease = turning ** 2 * (3 - 2 * turning);
        angle = fromAngle + (toAngle - fromAngle) * ease;

        const next = clampToScreen({
          x: from.x + (step.to.x - from.x) * t,
          y: from.y + (step.to.y - from.y) * yPhase - lift
        });
        if (t > 0) {
          element.dataset.gait = step.gait;
          if (step.gait === "walk" || step.gait === "climb") {
            traveled += length(position, next);
            const phase = traveled % 18;
            const progress = (phase % 9) / 9;
            const stride = (4.5 - progress * 9) / spriteScale;
            const lift = (Math.sin(progress * Math.PI) * 2) / spriteScale;
            const frontPlanted = phase < 9;
            element.style.setProperty(
              "--neko-front-paw",
              `${frontPlanted ? stride : -stride}px ${frontPlanted ? 0 : -lift}px`
            );
            element.style.setProperty(
              "--neko-back-paw",
              `${frontPlanted ? -stride : stride}px ${frontPlanted ? -lift : 0}px`
            );
          }
        }
        position = next;
        putAt(position, angle);
        if (t === 1) {
          segment = undefined;
          if (step.rest) {
            pauseUntil = now + 1450;
            delete element.dataset.gait;
            element.dataset.sitting = "true";
          }
        }
      }

      request = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(request);
      theft?.cancel();
      gagActive = false;
      if (carrying || recallTarget) return;
      if (segment) {
        route.unshift(segment.step);
        segment = undefined;
      }
      delete element.dataset.gait;
      if (!document.hidden && motion() !== "off") {
        request = requestAnimationFrame(tick);
      }
    };
    const updateControl = (heldPoint: Point | undefined, home: Point | undefined) => {
      if (heldPoint) {
        cancelAnimationFrame(request);
        theft?.cancel();
        gagActive = false;
        recallAnimation?.cancel();
        recallTarget = undefined;
        carrying = true;
        route = [];
        segment = undefined;
        pauseUntil = 0;
        angle = 0;
        position = {
          x: Math.max(halfSprite, Math.min(innerWidth - halfSprite, heldPoint.x)),
          y:
            Math.max(halfSprite, Math.min(innerHeight - halfSprite, heldPoint.y)) +
            footOffset
        };
        putAt(position, angle);
        delete element.dataset.sitting;
        element.dataset.gait = "held";
        return;
      }
      if (carrying) {
        carrying = false;
        position = clampToScreen(position);
        ({ surfaces, interiors } = collectSurfaces(scale));
        signature = JSON.stringify(surfaces);
        const spriteCenter = { x: position.x, y: position.y - footOffset };
        insideWindow = interiors.find(({ bounds }) => inside(spriteCenter, bounds))?.id;
        const interiorFloor = insideWindow
          ? surfaces.find(({ id }) => id === `${insideWindow}-interior-bottom`)
          : undefined;
        const landing = insideWindow
          ? dropInsideWindow(
              surfaces,
              {
                x: position.x,
                y: Math.min(position.y, interiorFloor?.from.y ?? position.y)
              },
              insideWindow
            )
          : dropToSurface(surfaces, position);
        if (!landing) insideWindow = undefined;
        route = landing ? [landing] : [];
        if (landing && motion() === "off") {
          position = landing.to;
          angle = landing.angle ?? 0;
          route = [];
          putAt(position, angle);
        }
        sync();
      }
      if (!home || recallTarget) return;
      recallTarget = home;
      cancelAnimationFrame(request);
      theft?.cancel();
      gagActive = false;
      delete element.dataset.sitting;
      element.dataset.gait = "recall";
      if (motion() === "off" || typeof element.animate !== "function") {
        returnHome.current();
        return;
      }

      const bounds = element.getBoundingClientRect();
      const startX = bounds.left + bounds.width / 2;
      const startY = bounds.top + bounds.height / 2;
      const dx = home.x - startX;
      const dy = home.y - startY;
      const translate = (x: number, y: number) =>
        translateAt(position.x + x, position.y + y);
      recallAnimation = element.animate(
        [
          { translate: translate(0, 0), rotate: `${angle}deg`, scale: 1 },
          {
            translate: translate(dx * 0.48, dy * 0.48 - 36 * scale),
            rotate: "0deg",
            scale: 0.82,
            offset: 0.55
          },
          {
            translate: translateAt(home.x, home.y + footOffset * 0.35),
            rotate: "0deg",
            scale: 0.35,
            opacity: 0
          }
        ],
        {
          duration: Math.min(720, 350 + Math.hypot(dx, dy) * 0.4),
          easing: "ease-in-out",
          fill: "forwards"
        }
      );
      recallAnimation.onfinish = () => returnHome.current();
    };
    control.current = updateControl;
    const track = (event: PointerEvent) => {
      if (event.pointerType !== "touch") cursor = { x: event.clientX, y: event.clientY };
    };
    const refresh = () => {
      lastScan = -Infinity;
    };
    document.addEventListener("pointermove", track, { passive: true });
    document.addEventListener("scroll", refresh, { capture: true, passive: true });
    window.addEventListener("resize", refresh);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    sync();
    updateControl(inputs.current.held, inputs.current.recall);
    return () => {
      control.current = undefined;
      theft?.cancel();
      recallAnimation?.cancel();
      cancelAnimationFrame(request);
      document.removeEventListener("pointermove", track);
      document.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", sync);
    };
  }, [origin, preference, scale]);

  return (
    <button
      id="neko-roaming"
      className="neko-desktop-sprite"
      ref={node}
      type="button"
      aria-label={`Return ${name} to the device`}
      title={`Return ${name} to the device`}
      onPointerDown={onPointerDown}
      onClick={onActivate ?? onReturn}
    >
      {children}
    </button>
  );
}

export function getNekoSpriteCenter(element: HTMLElement | null): Point | undefined {
  const box = element?.getBoundingClientRect();
  if (!box?.width || !box.height) return;
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
