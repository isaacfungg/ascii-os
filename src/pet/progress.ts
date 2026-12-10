export const petItems = {
  food: { name: "Treat", cost: 2 },
  toy: { name: "Toy ball", cost: 4 },
  bow: { name: "Pixel bow", cost: 8 },
  inverted: { name: "Inverse cat", cost: 12 },
  grid: { name: "Grid shell", cost: 14 }
} as const;

export type PetItem = keyof typeof petItems;
type Unlock = Exclude<PetItem, "food" | "toy">;
export type PetGame = "catch" | "reaction" | "memory";
export type PetPose =
  | "idle"
  | "walk"
  | "blink"
  | "stretch"
  | "eat"
  | "sleep"
  | "play"
  | "happy";
export const petStats = ["happiness", "fullness", "cleanliness", "energy"] as const;
export const petGames = ["catch", "reaction", "memory"] as const;
const unlocks = ["bow", "inverted", "grid"] as const;
export const minute = 60_000;
const interval = 15 * minute;

export function createPet(now: number) {
  return {
    name: "Neko",
    happiness: 80,
    fullness: 75,
    cleanliness: 90,
    energy: 85,
    coins: 8,
    food: 4,
    toy: 2,
    interactions: 0,
    born: now,
    updated: now,
    sleepUntil: 0,
    unlocked: [] as Unlock[],
    equipped: [] as Unlock[],
    wins: { catch: 0, reaction: 0, memory: 0 }
  };
}

export type Pet = ReturnType<typeof createPet>;
export type PetAction =
  | { type: "feed" | "pet" | "clean" | "sleep" | "toy" | "tick" }
  | { type: "buy"; item: PetItem }
  | { type: "equip"; item: Unlock }
  | { type: "rename"; name: string }
  | { type: "reward"; game: PetGame; score: number };

const limit = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
const count = (value: unknown, fallback: number, max = Number.MAX_SAFE_INTEGER) =>
  typeof value === "number" && Number.isFinite(value)
    ? limit(Math.floor(value), 0, max)
    : fallback;
const petName = (value: string) =>
  [...value.trim().replace(/[\u0000-\u001f\u007f-\u009f]/gu, "")].slice(0, 16).join("");

export function readPet(raw: string | null, now: number): Pet {
  const defaults = createPet(now);
  if (!raw) return defaults;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const saved = parsed as Record<string, unknown>;
    const pet = { ...defaults };
    // Legacy saves measured hunger in the opposite direction.
    const legacyFullness = 100 - count(saved.hunger, 100 - defaults.fullness, 100);
    for (const stat of petStats) {
      pet[stat] = count(
        saved[stat],
        stat === "fullness" ? legacyFullness : defaults[stat],
        100
      );
    }
    for (const key of ["food", "toy", "interactions", "coins"] as const)
      pet[key] = count(saved[key], defaults[key]);
    pet.born = count(saved.born, now, now);
    pet.updated = count(saved.updated, now, now);
    pet.sleepUntil = count(saved.sleepUntil, 0, now + minute);
    if (typeof saved.name === "string") pet.name = petName(saved.name) || defaults.name;
    const owned = saved.unlocked;
    const equipped = saved.equipped;
    if (Array.isArray(owned))
      pet.unlocked = unlocks.filter((item) => owned.includes(item));
    if (Array.isArray(equipped))
      pet.equipped = pet.unlocked.filter((item) => equipped.includes(item));
    if (saved.wins && typeof saved.wins === "object") {
      const wins = saved.wins as Record<string, unknown>;
      for (const game of petGames) pet.wins[game] = count(wins[game], 0);
    }
    return pet;
  } catch {
    return defaults;
  }
}

function advance(saved: Pet, now: number): Pet {
  const pet =
    saved.sleepUntil > 0 && saved.sleepUntil <= now ? { ...saved, sleepUntil: 0 } : saved;
  const steps = Math.floor((now - pet.updated) / interval);
  if (steps < 1) return pet;
  const elapsed = Math.min(steps, 8);
  return {
    ...pet,
    updated: pet.updated + steps * interval,
    fullness: Math.min(pet.fullness, Math.max(25, pet.fullness - 3 * elapsed)),
    energy: Math.min(pet.energy, Math.max(30, pet.energy - 2 * elapsed)),
    cleanliness: Math.min(pet.cleanliness, Math.max(35, pet.cleanliness - 2 * elapsed)),
    happiness: Math.min(pet.happiness, Math.max(40, pet.happiness - elapsed))
  };
}

export function gameCoins(game: PetGame, score: number) {
  if (!Number.isFinite(score) || score <= 0) return 0;
  if (game === "reaction") return limit(Math.round((950 - score) / 100), 1, 8);
  if (game === "memory") return limit(16 - Math.floor(score), 2, 12);
  return limit(Math.floor(score), 0, 10);
}

export function updatePet(current: Pet, action: PetAction, now: number): Pet {
  const pet = advance(current, now);
  const care = (changes: Partial<Pet>): Pet => ({
    ...pet,
    ...changes,
    interactions: Math.min(Number.MAX_SAFE_INTEGER, pet.interactions + 1)
  });
  switch (action.type) {
    case "tick":
      return pet;
    case "feed":
      return pet.food > 0
        ? care({ food: pet.food - 1, fullness: limit(pet.fullness + 30) })
        : pet;
    case "pet":
      return care({ happiness: limit(pet.happiness + 12) });
    case "clean":
      return care({ cleanliness: 100 });
    case "sleep":
      return pet.sleepUntil > now
        ? pet
        : care({ energy: limit(pet.energy + 35), sleepUntil: now + 45_000 });
    case "toy":
      return pet.toy > 0
        ? care({ toy: pet.toy - 1, happiness: limit(pet.happiness + 25) })
        : pet;
    case "rename": {
      const name = petName(action.name);
      return name && name !== pet.name ? { ...pet, name } : pet;
    }
    case "reward": {
      const coins = gameCoins(action.game, action.score);
      return coins
        ? care({
            coins: count(pet.coins + coins, pet.coins),
            happiness: limit(pet.happiness + 5),
            wins: { ...pet.wins, [action.game]: pet.wins[action.game] + 1 }
          })
        : pet;
    }
    case "buy": {
      const { item } = action;
      const coins = pet.coins - petItems[item].cost;
      if (coins < 0) return pet;
      if (item === "food" || item === "toy")
        return { ...pet, coins, [item]: pet[item] + 1 };
      return pet.unlocked.includes(item)
        ? pet
        : { ...pet, coins, unlocked: [...pet.unlocked, item] };
    }
    case "equip": {
      const { item } = action;
      if (!pet.unlocked.includes(item)) return pet;
      return {
        ...pet,
        equipped: pet.equipped.includes(item)
          ? pet.equipped.filter((entry) => entry !== item)
          : unlocks.filter((entry) => entry === item || pet.equipped.includes(entry))
      };
    }
  }
}
