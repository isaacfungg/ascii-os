import assert from "node:assert/strict";
import { test } from "node:test";
import { blocksGame } from "../src/arcade/blocks.js";
import type { ArcadeInput } from "../src/arcade/session.js";

const idle = new Set<ArcadeInput>();
const stamp = new Set<ArcadeInput>(["action"]);

test("Block Foundry routes cargo and rejects overfilled bins", () => {
  const round = blocksGame.createRound();
  const left = new Set<ArcadeInput>(["left"]);
  assert.match(round.initial.screen, /ORDER 1 of 3/);
  const moved = round.step(16, left);
  assert.match(moved.screen, /\| \. \[2] \.  \.  \. \|/);
  const placed = round.step(16, stamp);
  assert.equal(placed.score, 20);
  assert.match(placed.screen, /FILLED 0 2 0 0 0/);

  const fresh = blocksGame.createRound();
  assert.match(fresh.step(16, stamp).screen, /JAMS 1\/3/);
  assert.equal(fresh.step(100, stamp).score, 0);
});

test("Block Foundry ships all three orders with correctly routed loads", () => {
  const round = blocksGame.createRound();
  const routes = [1, 4, 2, 0, 3, 2, 0, 4, 1, 3, 4, 2, 0, 1, 3];
  let result = round.initial;
  for (const bin of routes) {
    const direction = bin < 2 ? "left" : "right";
    const held = new Set<ArcadeInput>([direction]);
    for (let count = 0; count < Math.abs(bin - 2); count++) {
      round.step(16, held);
      round.step(16, idle);
    }
    result = round.step(16, stamp);
    round.step(16, idle);
  }
  assert.equal(result.finished, true);
  assert.match(result.screen, /ALL ORDERS SHIPPED/);
  assert.equal(result.score, 630);
  assert.deepEqual(round.step(100, stamp), result);
});

test("Block Foundry advances falling cargo with time and ends after three jams", () => {
  const round = blocksGame.createRound();
  for (let tick = 0; tick < 36; tick++) round.step(50, idle);
  assert.match(round.step(50, idle).screen, /JAMS 1\/3/);
  round.step(16, stamp);
  round.step(16, idle);
  const result = round.step(16, stamp);
  assert.equal(result.finished, true);
  assert.match(result.screen, /FOUNDRY JAMMED/);
});
