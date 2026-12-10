import assert from "node:assert/strict";
import { test } from "node:test";
import { circuitGame } from "../src/arcade/circuit.js";
import type { ArcadeInput } from "../src/arcade/session.js";

function setup() {
  const round = circuitGame.createRound();
  const press = (input: ArcadeInput) => {
    round.step(0, new Set());
    return round.step(0, new Set([input]));
  };
  const move = (input: ArcadeInput, count: number) => {
    for (let i = 0; i < count; i++) press(input);
  };
  return { round, press, move };
}

test("Circuit Runner gates block movement until the relay changes signal", () => {
  const { round, press, move } = setup();
  move("right", 5);
  assert.match(press("right").screen, /Gate A is locked/);
  move("left", 2);
  assert.equal(press("action").score, 100);
  assert.equal(round.step(50, new Set(["action"])).score, 100);
  assert.match(round.step(50, new Set(["action"])).screen, /SIGNAL A/);
  assert.match(circuitGame.createRound().initial.screen, /SIGNAL B/);
});

test("Circuit Runner completes the route and freezes the resulting score", () => {
  const { round, press, move } = setup();
  move("right", 3);
  press("action");
  move("right", 13);
  move("down", 2);
  move("left", 16);
  move("down", 2);
  move("right", 3);
  assert.equal(press("action").score, 200);
  move("right", 12);
  const end = press("right");
  assert.equal(end.finished, true);
  assert.ok(end.score > 200);
  assert.deepEqual(round.step(50, new Set(["left"])), end);
  assert.equal(circuitGame.createRound().initial.score, 0);
});
