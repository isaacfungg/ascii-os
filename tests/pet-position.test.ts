import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultPetPosition,
  movePetPosition,
  readPetPosition
} from "../src/pet/position.js";

test("Neko starts in the bottom-right and restores a validated position", () => {
  assert.deepEqual(readPetPosition(null), defaultPetPosition);
  assert.deepEqual(readPetPosition("invalid JSON"), defaultPetPosition);
  assert.deepEqual(readPetPosition('{"x":0.35,"y":0.8}'), { x: 0.35, y: 0.8 });
  assert.deepEqual(readPetPosition('{"x":-1,"y":2}'), { x: 0, y: 1 });
  assert.deepEqual(readPetPosition('{"x":"0.5","y":0.8}'), defaultPetPosition);
});

test("moving Neko clamps to the visible workspace and tolerates a tight axis", () => {
  assert.deepEqual(
    movePetPosition(defaultPetPosition, { x: -100, y: -100 }, { x: 400, y: 200 }),
    {
      x: 0.75,
      y: 0.5
    }
  );
  assert.deepEqual(
    movePetPosition(defaultPetPosition, { x: -600, y: 100 }, { x: 400, y: 200 }),
    {
      x: 0,
      y: 1
    }
  );
  assert.deepEqual(
    movePetPosition({ x: 0.4, y: 0.5 }, { x: 10, y: 10 }, { x: 0, y: -5 }),
    {
      x: 0.4,
      y: 0.5
    }
  );
});

test("large drag coordinates clamp without changing the opposite axis", () => {
  const travel = { x: 1000, y: 400 };
  const corner = movePetPosition({ x: 0, y: 0 }, { x: 2400, y: -900 }, travel);
  assert.deepEqual(corner, { x: 1, y: 0 });
  assert.deepEqual(movePetPosition(corner, { x: -900, y: 220 }, travel), {
    x: 1 - 0.9,
    y: 0.55
  });
});
