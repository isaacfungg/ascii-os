import assert from "node:assert/strict";
import test from "node:test";
import { orbitGame } from "../src/arcade/orbit.js";
import type { ArcadeInput } from "../src/arcade/session.js";

const idle: ReadonlySet<ArcadeInput> = new Set();
const right = new Set<ArcadeInput>(["right"]);
const shield = new Set<ArcadeInput>(["action"]);

test("Orbit Patrol collects survey signals and restarts with a clean round", () => {
  const round = orbitGame.createRound();
  assert.equal(round.initial.score, 0);
  const collected = round.step(100, new Set(["up", "right"]));
  assert.equal(collected.score, 25);
  assert.match(collected.screen, /Shield 2\/2/);
  assert.deepEqual(orbitGame.createRound().initial, round.initial);
});

test("Orbit Patrol ends on an unshielded collision and a shield absorbs one impact", () => {
  const idleRound = orbitGame.createRound();
  let crashed = idleRound.initial;
  const shieldedRound = orbitGame.createRound();
  let protectedFrame = shieldedRound.initial;
  for (let step = 0; step < 27; step++) {
    crashed = idleRound.step(100, idle);
    protectedFrame = shieldedRound.step(100, shield);
  }
  assert.equal(crashed.finished, true);
  assert.match(crashed.screen, /Hull breach/);
  assert.deepEqual(idleRound.step(100, right), crashed);
  assert.equal(protectedFrame.finished, undefined);
  assert.match(protectedFrame.screen, /Shield 0\/2/);
});

test("Orbit Patrol applies simulation steps consistently across frame sizes", () => {
  const one = orbitGame.createRound();
  const split = orbitGame.createRound();
  split.step(40, right);
  assert.deepEqual(split.step(60, right), one.step(100, right));
});

test("Orbit Patrol buffers a short movement tap until the next simulation step", () => {
  const round = orbitGame.createRound();
  assert.equal(round.step(33, right), round.initial);
  assert.match(round.step(67, idle).screen, /^\| {4}>/m);
  assert.match(round.step(100, idle).screen, /^\| {4}>/m);
});
