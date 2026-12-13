import {
  clipDesktopSurface,
  type DesktopClip,
  type DesktopPoint as Point,
  type DesktopSurface
} from "./desktop-path";

export function clampToScreen({ x, y }: Point): Point {
  return {
    x: Math.max(1, Math.min(innerWidth - 1, x)),
    y: Math.max(1, Math.min(innerHeight - 1, y))
  };
}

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

export function inside(point: Point, box: DesktopClip) {
  return (
    point.x >= box.left &&
    point.x <= box.right &&
    point.y >= box.top &&
    point.y <= box.bottom
  );
}

function collectSurfaces(
  scale: number,
  candidatesFor: (content: HTMLElement) => HTMLElement[]
): {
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
    for (const [candidate, panel] of candidatesFor(content).entries()) {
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
        `${element.id}-panel-${platformId(panel)}`,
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

const platformIds = new WeakMap<HTMLElement, number>();
let nextPlatformId = 0;

function platformId(panel: HTMLElement) {
  if (panel.dataset.nekoPlatform) return panel.dataset.nekoPlatform;
  let id = platformIds.get(panel);
  if (id === undefined) {
    id = ++nextPlatformId;
    platformIds.set(panel, id);
  }
  return id;
}

export function observeDesktopSurfaces(desktop: HTMLElement, invalidate: () => void) {
  let candidates = new WeakMap<HTMLElement, HTMLElement[]>();
  const plane = desktop.querySelector(".os-window-plane");
  const observer = new MutationObserver((changes) => {
    const structureChanged = changes.some(({ addedNodes, removedNodes }) =>
      [...addedNodes, ...removedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE)
    );
    if (structureChanged) candidates = new WeakMap();
    if (
      structureChanged ||
      changes.some(
        ({ type, target }) =>
          type === "attributes" &&
          target instanceof HTMLElement &&
          target.matches(".os-window")
      )
    )
      invalidate();
  });
  if (plane)
    observer.observe(plane, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden"]
    });

  return {
    read(scale: number, fresh = false) {
      if (fresh) candidates = new WeakMap();
      return collectSurfaces(scale, (content) => {
        let panels = candidates.get(content);
        if (!panels) {
          panels = Array.from(content.querySelectorAll<HTMLElement>(panelSelector));
          candidates.set(content, panels);
        }
        return panels;
      });
    },
    disconnect: () => observer.disconnect()
  };
}
