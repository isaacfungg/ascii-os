import assert from "node:assert/strict";
import { test } from "node:test";
import { transitionSession } from "../src/shell/session.js";
import { createOrbitalFrame, createStarfield } from "../src/shell/wallpaper.js";

test("the shell preserves sleep, wake, restart, power on, and desktop entry", () => {
  assert.equal(transitionSession("login", "enter"), "desktop");
  assert.equal(transitionSession("desktop", "lock"), "login");
  assert.equal(transitionSession("desktop", "sleep"), "sleep");
  assert.equal(transitionSession("sleep", "power"), "login");
  assert.equal(transitionSession("desktop", "restart"), "boot");
  assert.equal(transitionSession("desktop", "shutdown"), "off");
  assert.equal(transitionSession("off", "power"), "boot");
  assert.equal(transitionSession("boot", "booted"), "login");
  assert.equal(transitionSession("sleep", "booted"), "sleep");
  assert.equal(transitionSession("desktop", "power"), "desktop");
});

test("the static wallpaper creates a deterministic fixed-cell ASCII frame", () => {
  const frame = createOrbitalFrame(96, 40);
  assert.equal(frame.length, 40);
  assert.ok(frame.every((row) => row.length === 96 && /^[ -~]+$/.test(row)));
  assert.ok(frame.join("").includes("#"));
  assert.ok(frame.join("").includes("."));
  assert.deepEqual(createOrbitalFrame(96, 40), frame);
});

test("the desktop starfield spans the viewport at a density that scales with its area", () => {
  const desktop = createStarfield(1536, 900);
  const phone = createStarfield(390, 844);

  assert.deepEqual(createStarfield(1536, 900), desktop);
  assert.ok(desktop.length > phone.length * 2);
  assert.deepEqual(
    new Set(desktop.map(({ glyph }) => glyph)),
    new Set([".", "+", "*", ":"])
  );
  assert.equal(new Set(desktop.map(({ tone }) => tone)).size, 4);
  for (const [left, top] of [
    [true, true],
    [true, false],
    [false, true],
    [false, false]
  ]) {
    assert.ok(desktop.some(({ x, y }) => x < 50 === left && y < 50 === top));
  }
  assert.ok(desktop.every(({ x, y }) => x > 0 && y > 0 && x < 100 && y < 100));
  const twinkles = desktop.flatMap(({ twinkle }) => (twinkle ? [twinkle] : []));
  assert.ok(twinkles.length > 1 && twinkles.length < desktop.length / 2);
  assert.ok(new Set(twinkles.map(({ duration }) => duration)).size > 1);
  assert.ok(
    twinkles.every(
      ({ duration, phase }) => duration >= 8 && duration < 17 && phase >= 0 && phase < 1
    )
  );
});

test("planet rotation can change independently of the starfield", () => {
  const stationary = createOrbitalFrame(100, 43, { includeStars: false });
  const rotated = createOrbitalFrame(100, 43, { includeStars: false, rotation: 0.2 });
  assert.notDeepEqual(rotated, stationary);
  assert.equal(rotated[0], stationary[0]);
});
