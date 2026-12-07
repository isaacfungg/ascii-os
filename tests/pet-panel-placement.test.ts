import assert from "node:assert/strict";
import { test } from "node:test";
import { placePetPanel } from "../src/pet/panel-placement.js";

const device = { width: 180, height: 190 };

test("the pet panel follows the device and chooses the available side", () => {
  const workspace = { width: 1000, height: 600 };
  assert.deepEqual(placePetPanel({ x: 0, y: 0 }, workspace, device), {
    side: "right",
    width: 312,
    height: 370,
    x: 188,
    y: 0
  });
  assert.deepEqual(placePetPanel({ x: 1, y: 1 }, workspace, device), {
    side: "left",
    width: 312,
    height: 370,
    x: 500,
    y: 230
  });
});

test("the pet panel uses vertical space on narrow screens", () => {
  const workspace = { width: 320, height: 460 };
  assert.deepEqual(placePetPanel({ x: 1, y: 1 }, workspace, device), {
    side: "above",
    width: 312,
    height: 262,
    x: 8,
    y: 0
  });
  assert.equal(placePetPanel({ x: 0, y: 0 }, workspace, device).side, "below");
});

test("the pet panel can fit inside a viewport with no adjacent space", () => {
  assert.deepEqual(placePetPanel({ x: 1, y: 1 }, { width: 180, height: 230 }, device), {
    side: "overlay",
    width: 180,
    height: 230,
    x: 0,
    y: 0
  });
});

test("the panel keeps its attached side across the middle of the desktop", () => {
  const workspace = { width: 1000, height: 600 };
  assert.equal(placePetPanel({ x: 0.5, y: 0.5 }, workspace, device, "left").side, "left");
  assert.equal(
    placePetPanel({ x: 0.5, y: 0.5 }, workspace, device, "right").side,
    "right"
  );
  assert.equal(placePetPanel({ x: 0, y: 0.5 }, workspace, device, "left").side, "right");
});
