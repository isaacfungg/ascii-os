import assert from "node:assert/strict";
import { test } from "node:test";
import { createPet, readPet, updatePet } from "../src/pet/progress.js";

test("care uses available food, tracks interactions, and caps offline changes", () => {
  const initial = createPet(0);
  const fed = updatePet(initial, { type: "feed" }, 0);
  assert.equal(fed.food, initial.food - 1);
  assert.equal(fed.fullness, 100);
  assert.equal(fed.interactions, 1);
  assert.equal(updatePet({ ...fed, food: 0 }, { type: "feed" }, 0).interactions, 1);
  const later = updatePet(fed, { type: "tick" }, 365 * 86400000);
  assert.ok(later.energy >= 30);
  assert.equal(later.fullness, 76);
});

test("earned coins buy consumables or permanent unlocks and survive a round trip", () => {
  const pet = createPet(0);
  const earned = updatePet(pet, { type: "reward", game: "memory", score: 4 }, 0);
  assert.ok(earned.coins > pet.coins);
  const bought = updatePet(earned, { type: "buy", item: "bow" }, 0);
  assert.ok(bought.unlocked.includes("bow"));
  assert.deepEqual(updatePet(bought, { type: "buy", item: "bow" }, 0), bought);
  const equipped = updatePet(bought, { type: "equip", item: "bow" }, 0);
  const renamed = updatePet(equipped, { type: "rename", name: " Pixel " }, 0);
  assert.deepEqual(readPet(JSON.stringify(renamed), 0), renamed);
  assert.equal(renamed.name, "Pixel");
  assert.equal(readPet('{"name":42}', 0).name, "Neko");
});

test("sleep is temporary, care improves stats and toys are consumed", () => {
  const initial = createPet(0);
  const sleeping = updatePet(initial, { type: "sleep" }, 0);
  assert.ok(sleeping.energy > initial.energy);
  assert.equal(updatePet(sleeping, { type: "sleep" }, 100), sleeping);
  assert.equal(updatePet(sleeping, { type: "tick" }, 45_000).sleepUntil, 0);
  assert.equal(updatePet(initial, { type: "clean" }, 0).cleanliness, 100);
  assert.ok(updatePet(initial, { type: "pet" }, 0).happiness > initial.happiness);
  assert.equal(updatePet(initial, { type: "toy" }, 0).toy, 1);
});

test("the shop rejects unaffordable or unowned items and game rewards scale", () => {
  const pet = createPet(0);
  assert.equal(updatePet(pet, { type: "buy", item: "grid" }, 0), pet);
  assert.equal(updatePet(pet, { type: "equip", item: "bow" }, 0), pet);
  assert.equal(updatePet(pet, { type: "reward", game: "catch", score: 0 }, 0), pet);
  const reward = (game: "catch" | "reaction" | "memory", score: number) =>
    updatePet(pet, { type: "reward", game, score }, 0).coins;
  assert.ok(reward("catch", 8) > reward("catch", 2));
  assert.ok(reward("reaction", 250) > reward("reaction", 850));
  assert.ok(reward("memory", 4) > reward("memory", 12));
});

test("legacy hunger is inverted once without losing the rest of the save", () => {
  const legacy = { name: "Pixel", hunger: 38, coins: 21, interactions: 17 };
  const migrated = readPet(JSON.stringify(legacy), 0);
  assert.equal(migrated.fullness, 62);
  assert.equal(migrated.name, legacy.name);
  assert.equal(migrated.coins, legacy.coins);
  assert.equal(migrated.interactions, legacy.interactions);
  assert.equal(Object.hasOwn(migrated, "hunger"), false);
  assert.deepEqual(readPet(JSON.stringify(migrated), 0), migrated);
  assert.equal(readPet('{"fullness":0,"hunger":0}', 0).fullness, 0);
  assert.equal(readPet('{"hunger":131}', 0).fullness, 0);
});

test("fullness decreases gradually without dropping below the inactivity floor", () => {
  const initial = createPet(0);
  const tick = 15 * 60_000;
  assert.equal(updatePet(initial, { type: "tick" }, tick).fullness, initial.fullness - 3);
  const low = { ...initial, fullness: 26 };
  assert.equal(updatePet(low, { type: "tick" }, tick).fullness, 25);
  const starving = { ...initial, fullness: 0 };
  assert.equal(updatePet(starving, { type: "tick" }, tick).fullness, 0);
  assert.equal(updatePet(starving, { type: "feed" }, 0).fullness, 30);
});
