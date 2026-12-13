import assert from "node:assert/strict";
import { test } from "node:test";
import { readArcadeRecords, recordArcadeScore } from "../src/arcade/records.js";
import { minute, readPet, updatePet } from "../src/pet/progress.js";
import { createProgressStorage } from "../src/utils/progress-storage.js";

function sharedStorage(initial: string | null = null) {
  let raw = initial;
  let queue = Promise.resolve();
  return {
    read: () => raw,
    write: (_key: string, value: string) => {
      raw = value;
    },
    exclusive: (_key: string, commit: () => void) => {
      queue = queue.then(commit);
      return queue;
    }
  };
}

test("simultaneous rounds from stale tabs keep the best, latest and round count", async () => {
  const storage = sharedStorage('{"orbit":{"best":10,"latest":10,"rounds":1}}');
  const a = createProgressStorage("scores", readArcadeRecords, storage);
  const b = createProgressStorage("scores", readArcadeRecords, storage);
  await Promise.all([
    a.update((records) => recordArcadeScore(records, "orbit", 99)),
    b.update((records) => recordArcadeScore(records, "orbit", 3)),
    a.update((records) => recordArcadeScore(records, "blocks", 45))
  ]);
  b.refresh();
  b.refresh();
  assert.deepEqual(b.getSnapshot(), {
    orbit: { best: 99, latest: 3, rounds: 3 },
    blocks: { best: 45, latest: 45, rounds: 1 }
  });
  assert.deepEqual(readArcadeRecords(storage.read()), b.getSnapshot());
});

test("stale pet ticks and concurrent purchases preserve v1 saves and apply rewards once", async () => {
  const storage = sharedStorage('{"name":"Kit","hunger":38,"coins":8}');
  const decode = (raw: string | null) => readPet(raw, 0);
  const a = createProgressStorage("neko", decode, storage);
  const b = createProgressStorage("neko", decode, storage);
  await Promise.all([
    a.update((pet) => updatePet(pet, { type: "buy", item: "bow" }, 0)),
    b.update((pet) => updatePet(pet, { type: "buy", item: "food" }, 0)),
    a.update((pet) => updatePet(pet, { type: "reward", game: "catch", score: 9 }, 0)),
    b.update((pet) => updatePet(pet, { type: "tick" }, 15 * minute))
  ]);
  const result = readPet(storage.read(), 15 * minute);
  assert.equal(result.name, "Kit");
  assert.equal(result.fullness, 59);
  assert.equal(result.food, 4);
  assert.equal(result.coins, 9);
  assert.equal(result.wins.catch, 1);
  assert.deepEqual(result.unlocked, ["bow"]);
  assert.deepEqual(b.getSnapshot(), result);
});

test("transient storage failure retains local progress without double-counting", async () => {
  const storage = sharedStorage();
  const write = storage.write;
  storage.write = () => {
    throw new Error("Quota exceeded");
  };
  const scores = createProgressStorage("scores", readArcadeRecords, storage);
  await scores.update((records) => recordArcadeScore(records, "orbit", 40));
  scores.refresh();
  assert.equal(scores.getSnapshot().orbit.best, 40);
  storage.write = write;
  await scores.update((records) => recordArcadeScore(records, "orbit", 20));
  assert.deepEqual(readArcadeRecords(storage.read()).orbit, {
    best: 40,
    latest: 20,
    rounds: 2
  });
});
