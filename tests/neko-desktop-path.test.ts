import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clipDesktopSurface,
  dropInsideWindow,
  dropToSurface,
  landingBelow,
  nearestSurfaceAngle,
  planDesktopRoute,
  surfaceFacing,
  type DesktopSurface
} from "../src/pet/desktop-path.js";

function platform(id: string, left: number, right: number, y: number): DesktopSurface {
  return { id, from: { x: left, y }, to: { x: right, y }, kind: "platform" };
}

test("Neko walks to a connected window corner before climbing its edge", () => {
  const roof = platform("window", 150, 300, 120);
  const edge: DesktopSurface = {
    id: "window-left",
    from: { x: 150, y: 120 },
    to: { x: 150, y: 250 },
    kind: "wall"
  };
  const route = planDesktopRoute(
    [roof, edge],
    { x: 250, y: 120 },
    { x: 150, y: 242 },
    "window-left"
  );
  assert.deepEqual(route, [
    { to: { x: 150, y: 120 }, gait: "walk" },
    { to: { x: 150, y: 242 }, gait: "climb" }
  ]);
});

test("Neko jumps to a nearby ledge and walks to its destination", () => {
  const roof = platform("window", 150, 300, 120);
  const dock = { ...platform("dock", 340, 540, 165), rest: true };
  const route = planDesktopRoute(
    [roof, dock],
    { x: 230, y: 120 },
    { x: 480, y: 165 },
    "dock"
  );
  assert.deepEqual(route, [
    { to: { x: 300, y: 120 }, gait: "walk" },
    { to: { x: 340, y: 165 }, gait: "jump" },
    { to: { x: 480, y: 165 }, gait: "walk", rest: true }
  ]);
});

test("disconnected surfaces do not produce direct airborne walking", () => {
  const roof = platform("window", 150, 300, 120);
  const dock = platform("dock", 550, 690, 320);
  const route = planDesktopRoute(
    [roof, dock],
    { x: 230, y: 120 },
    { x: 560, y: 320 },
    "dock"
  );
  assert.ok(route.every(({ to, gait }) => to.y === 120 && gait === "walk"));
});

test("falling after a window closes targets the next live support directly below", () => {
  const floor = platform("floor", 30, 750, 570);
  const dock = platform("dock", 300, 600, 500);
  const window = platform("window", 270, 550, 420);
  const cat = { x: 400, y: 130 };
  assert.equal(landingBelow([floor, dock, window], cat)?.id, "window");
  assert.equal(landingBelow([floor, dock], cat)?.id, "dock");
  assert.equal(landingBelow([floor, dock], { x: 200, y: 130 })?.id, "floor");
});

test("a fall between connected platforms stops at the first intervening ledge", () => {
  const roof = platform("window", 210, 300, 120);
  const middle = platform("mid", 210, 300, 270);
  const floor = platform("floor", 30, 750, 570);
  const route = planDesktopRoute(
    [roof, middle, floor],
    { x: 250, y: 120 },
    { x: 255, y: 570 },
    "floor"
  );
  assert.deepEqual(
    route.filter(({ gait }) => gait === "fall").map(({ to }) => to.y),
    [270, 570]
  );
});

test("window paths carry the orientation of all four borders", () => {
  const surfaces: DesktopSurface[] = [
    { ...platform("top", 200, 500, 150), angle: 0 },
    {
      id: "right",
      from: { x: 500, y: 150 },
      to: { x: 500, y: 400 },
      kind: "wall",
      angle: 90
    },
    { ...platform("bottom", 200, 500, 400), angle: 180 },
    {
      id: "left",
      from: { x: 200, y: 150 },
      to: { x: 200, y: 400 },
      kind: "wall",
      angle: 270
    }
  ];
  const route = planDesktopRoute(
    surfaces,
    { x: 450, y: 150 },
    { x: 445, y: 400 },
    "bottom"
  );
  assert.deepEqual(
    route.map(({ angle }) => angle),
    [0, 90, 180]
  );
  assert.equal(
    planDesktopRoute(surfaces, { x: 200, y: 280 }, { x: 200, y: 355 }, "left").at(-1)
      ?.angle,
    270
  );
});

test("the desktop floor remains connected behind the Dock", () => {
  const floor = { ...platform("floor", 1, 719, 500), angle: 0 as const };
  const dock = { ...platform("dock", 250, 470, 450), angle: 0 as const, rest: true };
  const route = planDesktopRoute(
    [floor, dock],
    { x: 190, y: 500 },
    { x: 520, y: 500 },
    "floor"
  );
  assert.ok(route.length > 0);
  assert.ok(
    route.every(({ gait, to, angle }) => gait === "walk" && to.y === 500 && angle === 0)
  );
  assert.deepEqual(route.at(-1)?.to, { x: 520, y: 500 });
});

test("corner rotations take the short direction and mirroring follows the surface tangent", () => {
  assert.equal(nearestSurfaceAngle(270, 0), 360);
  assert.equal(nearestSurfaceAngle(0, 270), -90);
  assert.equal(surfaceFacing({ x: 10, y: 20 }, { x: 10, y: 30 }, 90), "right");
  assert.equal(surfaceFacing({ x: 10, y: 20 }, { x: 10, y: 30 }, 270), "left");
  assert.equal(surfaceFacing({ x: 10, y: 20 }, { x: 30, y: 20 }, 180), "left");
});

test("the underside of a window is a route but cannot catch a falling cat", () => {
  const underside = { ...platform("underside", 200, 500, 300), angle: 180 as const };
  const ground = { ...platform("floor", 1, 719, 500), angle: 0 as const };
  assert.equal(landingBelow([underside, ground], { x: 300, y: 200 })?.id, "floor");
});

test("internal borders are split against foreground windows and clipped by their scrollport", () => {
  const track = platform("panel", 10, 260, 80);
  const viewport = { left: 35, top: 20, right: 230, bottom: 170 };
  const foreground = { left: 98, top: 50, right: 142, bottom: 120 };
  const visible = clipDesktopSurface(track, viewport, [foreground]);
  assert.deepEqual(
    visible.map(({ from, to }) => [from.x, to.x]),
    [
      [35, 98],
      [142, 230]
    ]
  );
  assert.deepEqual(
    clipDesktopSurface(platform("hidden", 10, 260, 200), viewport, []),
    []
  );
});

test("a released cat settles against a nearby wall or falls onto the next platform", () => {
  const wall: DesktopSurface = {
    id: "panel-left",
    from: { x: 180, y: 100 },
    to: { x: 180, y: 250 },
    kind: "wall",
    angle: 270
  };
  const deck = { ...platform("panel-top", 200, 400, 200), angle: 0 as const };
  const floor = { ...platform("floor", 0, 600, 400), angle: 0 as const };
  assert.deepEqual(dropToSurface([wall, deck, floor], { x: 174, y: 149 }), {
    gait: "settle",
    to: { x: 180, y: 149 },
    angle: 270
  });
  assert.deepEqual(dropToSurface([wall, deck, floor], { x: 300, y: 75 }), {
    gait: "fall",
    to: { x: 300, y: 200 },
    angle: 0
  });
});

test("an in-window drop chooses the first interior platform below, never the outer roof", () => {
  const windowId = "projects";
  const roof = platform("projects-top", 80, 500, 90);
  const otherWindow = {
    ...platform("about-box", 120, 350, 107),
    interior: true,
    windowId: "about"
  };
  const above = { ...platform("projects-above", 120, 350, 99), interior: true, windowId };
  const card = {
    ...platform("projects-card", 120, 350, 145),
    interior: true,
    windowId,
    angle: 0 as const
  };
  const lower = {
    ...platform("projects-lower", 120, 350, 200),
    interior: true,
    windowId
  };
  assert.deepEqual(
    dropInsideWindow(
      [roof, otherWindow, above, card, lower],
      { x: 200, y: 103 },
      windowId
    ),
    { to: { x: 200, y: 145 }, gait: "fall", angle: 0 }
  );
});

test("an in-window drop settles onto a nearby interior surface without moving sideways", () => {
  const windowId = "projects";
  const card = {
    ...platform("projects-card", 120, 350, 145),
    interior: true,
    windowId,
    angle: 0 as const
  };
  assert.deepEqual(dropInsideWindow([card], { x: 200, y: 136 }, windowId), {
    to: { x: 200, y: 145 },
    gait: "settle",
    angle: 0
  });
  assert.equal(dropInsideWindow([card], { x: 200, y: 146 }, windowId), undefined);
});

test("a narrow window interior connects its floor to a wall and ceiling", () => {
  const floor = { ...platform("interior-floor", 0, 390, 715), angle: 0 as const };
  const ceiling = { ...platform("interior-ceiling", 0, 390, 228), angle: 180 as const };
  const wall: DesktopSurface = {
    id: "interior-left",
    from: { x: 0, y: 228 },
    to: { x: 0, y: 715 },
    kind: "wall",
    angle: 90
  };
  const highPanel = platform("high-panel", 260, 340, 315);
  const route = planDesktopRoute(
    [floor, ceiling, wall, highPanel],
    { x: 160, y: 715 },
    { x: 110, y: 228 },
    ceiling.id
  );
  const climb = route.findIndex(({ gait }) => gait === "climb");
  assert.ok(climb > 0);
  assert.ok(route.slice(0, climb).every(({ to, angle }) => to.y === 715 && angle === 0));
  assert.deepEqual(route[climb], { to: { x: 0, y: 228 }, gait: "climb", angle: 90 });
  assert.deepEqual(route.at(-1), { to: { x: 110, y: 228 }, gait: "walk", angle: 180 });
});
