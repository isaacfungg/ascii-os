export interface PetPosition {
  x: number;
  y: number;
}

export const defaultPetPosition: PetPosition = { x: 1, y: 1 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function readPetPosition(value: string | null): PetPosition {
  if (value === null) return defaultPetPosition;
  try {
    const saved: unknown = JSON.parse(value);
    if (
      saved &&
      typeof saved === "object" &&
      "x" in saved &&
      typeof saved.x === "number" &&
      Number.isFinite(saved.x) &&
      "y" in saved &&
      typeof saved.y === "number" &&
      Number.isFinite(saved.y)
    ) {
      return { x: clamp(saved.x), y: clamp(saved.y) };
    }
  } catch {
    // A corrupt browser preference falls back to the default corner.
  }
  return defaultPetPosition;
}

export function movePetPosition(
  position: PetPosition,
  delta: PetPosition,
  travel: PetPosition
): PetPosition {
  return {
    x: travel.x > 0 ? clamp(position.x + delta.x / travel.x) : position.x,
    y: travel.y > 0 ? clamp(position.y + delta.y / travel.y) : position.y
  };
}
