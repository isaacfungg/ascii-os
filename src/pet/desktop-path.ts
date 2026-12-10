export interface DesktopPoint {
  x: number;
  y: number;
}

export type SurfaceAngle = 0 | 90 | 180 | 270;

export interface DesktopSurface {
  id: string;
  from: DesktopPoint;
  to: DesktopPoint;
  kind: "platform" | "wall";
  angle?: SurfaceAngle;
  rest?: boolean;
  windowId?: string;
  interior?: boolean;
}

export interface DesktopStep {
  to: DesktopPoint;
  gait: "walk" | "climb" | "jump" | "fall" | "settle";
  angle?: SurfaceAngle;
  rest?: boolean;
}

interface TrackNode {
  point: DesktopPoint;
  id: number;
  angle?: SurfaceAngle;
  links: { node: TrackNode; gait: DesktopStep["gait"]; cost: number }[];
}

const maxJumpAcross = 105;
const maxJumpUp = 95;
const maxJumpDown = 75;
const distance = (a: DesktopPoint, b: DesktopPoint) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function projectToSurface(
  point: DesktopPoint,
  { from, to }: DesktopSurface
): DesktopPoint {
  return { x: clamp(point.x, from.x, to.x), y: clamp(point.y, from.y, to.y) };
}

export function landingBelow(surfaces: readonly DesktopSurface[], point: DesktopPoint) {
  return surfaces
    .filter(
      ({ from, to, kind, angle }) =>
        kind === "platform" &&
        angle !== 180 &&
        from.x <= point.x &&
        to.x >= point.x &&
        from.y >= point.y
    )
    .sort((a, b) => a.from.y - b.from.y)[0];
}

function closestPoints(a: DesktopSurface, b: DesktopSurface) {
  const left = a.kind === "platform" ? a : b;
  const right = a.kind === "platform" ? b : a;
  if (left.kind !== right.kind) {
    const horizontal = projectToSurface(right.from, left);
    const vertical = projectToSurface(horizontal, right);
    return left === a ? [horizontal, vertical] : [vertical, horizontal];
  }

  const axis = a.kind === "platform" ? "x" : "y";
  const overlapStart = Math.max(a.from[axis], b.from[axis]);
  const overlapEnd = Math.min(a.to[axis], b.to[axis]);
  const middle = (overlapStart + overlapEnd) / 2;
  return [
    projectToSurface({ ...a.from, [axis]: middle }, a),
    projectToSurface({ ...b.from, [axis]: middle }, b)
  ];
}

function crossing(
  from: DesktopPoint,
  to: DesktopPoint,
  landing: DesktopSurface,
  surfaces: readonly DesktopSurface[]
): DesktopStep["gait"] | undefined {
  const dy = to.y - from.y;
  const dx = Math.abs(to.x - from.x);
  if (dx < 0.01 && Math.abs(dy) < 0.01) {
    return landing.kind === "platform" ? "walk" : "climb";
  }
  if (dx < 0.01 && dy > 0 && landing.kind === "platform") {
    return landingBelow(surfaces, { x: from.x, y: from.y + 0.01 })?.from.y === to.y
      ? "fall"
      : undefined;
  }
  return dx <= maxJumpAcross && dy >= -maxJumpUp && dy <= maxJumpDown
    ? "jump"
    : undefined;
}

export function planDesktopRoute(
  surfaces: readonly DesktopSurface[],
  start: DesktopPoint,
  goal: DesktopPoint,
  preferred?: string
): DesktopStep[] {
  let id = 0;
  const nodes: TrackNode[] = [];
  const tracks = surfaces.map((surface) => ({ surface, nodes: [] as TrackNode[] }));
  type Track = (typeof tracks)[number];

  const add = (track: Track, point: DesktopPoint) => {
    const existing = track.nodes.find((node) => distance(node.point, point) < 0.01);
    if (existing) return existing;
    const node = { id: id++, point, angle: track.surface.angle, links: [] };
    track.nodes.push(node);
    nodes.push(node);
    return node;
  };

  const connect = (start: TrackNode, end: TrackNode, gait: DesktopStep["gait"]) => {
    const penalty = gait === "jump" ? 100 : gait === "fall" ? 35 : 0;
    start.links.push({
      node: end,
      gait,
      cost: distance(start.point, end.point) + penalty + 0.01
    });
  };

  let source: TrackNode | undefined;
  let sourceDistance = Infinity;
  const goals: { track: Track; node: TrackNode }[] = [];
  for (const track of tracks) {
    add(track, track.surface.from);
    add(track, track.surface.to);
    const projected = projectToSurface(start, track.surface);
    const gap = distance(start, projected);
    if (gap < sourceDistance) {
      source = add(track, projected);
      sourceDistance = gap;
    }
    goals.push({ track, node: add(track, projectToSurface(goal, track.surface)) });
  }
  if (!source || sourceDistance > 2) return [];

  for (let index = 0; index < tracks.length; index++) {
    const a = tracks[index];
    for (const b of tracks.slice(index + 1)) {
      const [p, q] = closestPoints(a.surface, b.surface);
      const forward = crossing(p, q, b.surface, surfaces);
      const backward = crossing(q, p, a.surface, surfaces);
      if (!forward && !backward) continue;

      const from = add(a, p);
      const to = add(b, q);
      if (forward) connect(from, to, forward);
      if (backward) connect(to, from, backward);
    }
  }

  for (const { surface, nodes: track } of tracks) {
    const axis = surface.kind === "platform" ? "x" : "y";
    track.sort((a, b) => a.point[axis] - b.point[axis]);
    for (let index = 1; index < track.length; index++) {
      const gait = surface.kind === "platform" ? "walk" : "climb";
      connect(track[index - 1], track[index], gait);
      connect(track[index], track[index - 1], gait);
    }
  }

  const remaining = new Set(nodes);
  const costs = new Map([[source.id, 0]]);
  const previous = new Map<number, { node: TrackNode; gait: DesktopStep["gait"] }>();
  while (remaining.size) {
    let current: TrackNode | undefined;
    let cost = Infinity;
    for (const node of remaining) {
      const candidate = costs.get(node.id) ?? Infinity;
      if (candidate < cost) {
        current = node;
        cost = candidate;
      }
    }
    if (!current) break;
    remaining.delete(current);
    for (const link of current.links) {
      const next = cost + link.cost;
      if (next < (costs.get(link.node.id) ?? Infinity)) {
        costs.set(link.node.id, next);
        previous.set(link.node.id, { node: current, gait: link.gait });
      }
    }
  }

  const ranked = goals
    .filter(({ node }) => costs.has(node.id))
    .sort((a, b) => {
      const rank = ({ node, track }: (typeof goals)[number]) =>
        distance(node.point, goal) +
        (costs.get(node.id) ?? 0) * 0.04 +
        (preferred && track.surface.id !== preferred ? 400 : 0);
      return rank(a) - rank(b);
    });
  const selected = ranked[0];
  if (!selected) return [];
  let cursor = selected.node;
  const steps: DesktopStep[] = [];
  while (cursor !== source) {
    const link = previous.get(cursor.id);
    if (!link) break;
    if (distance(link.node.point, cursor.point) >= 0.01) {
      steps.unshift({
        to: cursor.point,
        gait: link.gait,
        ...(cursor.angle === undefined ? {} : { angle: cursor.angle })
      });
    }
    cursor = link.node;
  }
  const last = steps.at(-1);
  if (last && selected.track.surface.rest) last.rest = true;
  return steps;
}

// Rotate through the closest equivalent angle while keeping the contact point fixed.
export function nearestSurfaceAngle(current: number, target: number): number {
  return current + ((((target - current + 180) % 360) + 360) % 360) - 180;
}

export function surfaceFacing(from: DesktopPoint, to: DesktopPoint, angle: number) {
  const radians = (angle * Math.PI) / 180;
  const travel =
    (to.x - from.x) * Math.cos(radians) + (to.y - from.y) * Math.sin(radians);
  if (Math.abs(travel) < 0.5) return undefined;
  return travel < 0 ? "left" : "right";
}

export interface DesktopClip {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function clipDesktopSurface(
  surface: DesktopSurface,
  clip: DesktopClip,
  covered: readonly DesktopClip[]
): DesktopSurface[] {
  const horizontal = surface.kind === "platform";
  const axis = horizontal ? "x" : "y";
  const line = horizontal ? surface.from.y : surface.from.x;
  const across = (rect: DesktopClip) =>
    horizontal ? [rect.top, rect.bottom] : [rect.left, rect.right];
  const along = (rect: DesktopClip) =>
    horizontal ? [rect.left, rect.right] : [rect.top, rect.bottom];
  const [low, high] = across(clip);
  if (line < low || line > high) return [];
  const [first, last] = along(clip);
  let segments = [
    [Math.max(first, surface.from[axis]), Math.min(last, surface.to[axis])]
  ];
  for (const rect of covered) {
    const [before, after] = across(rect);
    if (line <= before || line >= after) continue;
    const [start, end] = along(rect);
    segments = segments.flatMap(([a, b]) =>
      start >= b || end <= a
        ? [[a, b]]
        : [
            [a, Math.min(b, start)],
            [Math.max(a, end), b]
          ]
    );
  }
  return segments
    .filter(([a, b]) => b - a > 1)
    .map(([a, b], index) => ({
      ...surface,
      id: index === 0 ? surface.id : `${surface.id}:${index}`,
      from: { ...surface.from, [axis]: a },
      to: { ...surface.to, [axis]: b }
    }));
}

export function dropInsideWindow(
  surfaces: readonly DesktopSurface[],
  point: DesktopPoint,
  windowId: string
): DesktopStep | undefined {
  const landing = landingBelow(
    surfaces.filter((surface) => surface.windowId === windowId && surface.interior),
    point
  );
  if (!landing) return undefined;
  return {
    to: { x: point.x, y: landing.from.y },
    gait: landing.from.y - point.y <= 16 ? "settle" : "fall",
    angle: landing.angle
  };
}

export function dropToSurface(
  surfaces: readonly DesktopSurface[],
  point: DesktopPoint
): DesktopStep | undefined {
  let nearest: DesktopSurface | undefined;
  let gap = 16;
  for (const surface of surfaces) {
    const candidate = distance(point, projectToSurface(point, surface));
    if (candidate > gap) continue;
    nearest = surface;
    gap = candidate;
  }
  if (nearest)
    return {
      to: projectToSurface(point, nearest),
      gait: "settle",
      angle: nearest.angle
    };

  const landing = landingBelow(surfaces, point);
  if (landing)
    return {
      to: { x: point.x, y: landing.from.y },
      gait: "fall",
      angle: landing.angle
    };
}
