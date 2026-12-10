import assert from "node:assert/strict";
import { test } from "node:test";
import { readArcadeRecords, recordArcadeScore } from "../src/arcade/records.js";
import {
  inputForKey,
  startArcadeSession,
  type ArcadeGame
} from "../src/arcade/session.js";

test("arcade rounds pause, resume, finish and restart with fresh state", () => {
  const game: ArcadeGame = {
    createRound() {
      let score = 0;
      return {
        initial: { screen: "", score },
        step(elapsed, held) {
          assert.ok(elapsed <= 50);
          score += Number(held.has("action"));
          return { screen: "#", score, finished: score === 2 ? true : undefined };
        }
      };
    }
  };
  const run = startArcadeSession(game);
  const held = new Set(["action"] as const);
  run.pause();
  assert.equal(run.tick(1000, held).score, 0);
  run.resume();
  assert.equal(run.tick(1000, held).score, 1);
  assert.equal(run.tick(20, held).score, 2);
  assert.equal(run.phase, "finished");
  run.resume();
  assert.equal(run.tick(20, held).score, 2);
  assert.equal(startArcadeSession(game).frame.score, 0);
});

test("arcade maps arrows, WASD and space to shared game input", () => {
  assert.equal(inputForKey("ArrowLeft"), "left");
  assert.equal(inputForKey("W"), "up");
  assert.equal(inputForKey(" "), "action");
  assert.equal(inputForKey("Escape"), undefined);
});

test("arcade personal records survive reload and keep separate best and latest scores", () => {
  const first = recordArcadeScore({}, "orbit", 12);
  const second = recordArcadeScore(first, "orbit", 3);
  assert.equal(first.orbit.rounds, 1);
  assert.deepEqual(second.orbit, { best: 12, latest: 3, rounds: 2 });
  assert.deepEqual(readArcadeRecords(JSON.stringify(second)), second);
  assert.deepEqual(readArcadeRecords("broken"), {});
  assert.deepEqual(readArcadeRecords('{"orbit":{"best":3,"latest":4,"rounds":1}}'), {});
  assert.equal(recordArcadeScore(second, "orbit", -1), second);
});
