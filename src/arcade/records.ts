export interface ArcadeRecord {
  best: number;
  latest: number;
  rounds: number;
}

export type ArcadeRecords = Record<string, ArcadeRecord>;
const scoreValue = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function readArcadeRecords(raw: string | null): ArcadeRecords {
  try {
    const data: unknown = JSON.parse(raw ?? "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter(
        ([id, record]) =>
          /^[a-z][a-z0-9-]*$/.test(id) &&
          record &&
          scoreValue(record.best) &&
          scoreValue(record.latest) &&
          scoreValue(record.rounds) &&
          record.rounds > 0 &&
          record.latest <= record.best
      )
    );
  } catch {
    return {};
  }
}

export function recordArcadeScore(
  records: ArcadeRecords,
  id: string,
  score: number
): ArcadeRecords {
  if (!scoreValue(score) || !/^[a-z][a-z0-9-]*$/.test(id)) return records;
  const previous = Object.prototype.hasOwnProperty.call(records, id)
    ? records[id]
    : undefined;
  return {
    ...records,
    [id]: {
      best: Math.max(previous?.best ?? 0, score),
      latest: score,
      rounds: Math.min(Number.MAX_SAFE_INTEGER, (previous?.rounds ?? 0) + 1)
    }
  };
}
