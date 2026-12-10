import assert from "node:assert/strict";
import { test } from "node:test";
import { spiralPoint, viewportToLocal } from "../src/shell/black-hole-path.js";

test("black hole paths end exactly at the center from either direction", () => {
  const center = { x: 375.5, y: 280.25 };
  const source = { x: 900, y: 12 };
  for (const direction of [-1, 1]) {
    assert.deepEqual(spiralPoint(source, center, 0, direction), source);
    assert.deepEqual(spiralPoint(source, center, 1, direction), center);
    const distance = (t: number) => {
      const point = spiralPoint(source, center, t, direction);
      return Math.hypot(point.x - center.x, point.y - center.y);
    };
    assert.ok(distance(0.75) - distance(1) > distance(0) - distance(0.25));
  }
});

test("viewport motion is inverted through a rotated and scaled parent", () => {
  const horizontal = { x: 0, y: 2 };
  const vertical = { x: -3, y: 0 };
  assert.deepEqual(viewportToLocal({ x: 45, y: 28 }, horizontal, vertical), {
    x: 14,
    y: -15
  });
});
