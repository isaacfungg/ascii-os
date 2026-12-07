import { ringRadius, ringTilt } from "./solar-orbit.js";

const shade = ".:-=+*#%@";
const cosTilt = Math.cos(ringTilt);
const sinTilt = Math.sin(ringTilt);

interface OrbitalFrameOptions {
  includeStars?: boolean;
  rotation?: number;
}

export function createOrbitalFrame(
  columns: number,
  rows: number,
  { includeStars = true, rotation = 0 }: OrbitalFrameOptions = {}
): string[] {
  return createOrbitalRenderer(columns, rows, includeStars)(rotation);
}

function createOrbitalRenderer(columns: number, rows: number, includeStars: boolean) {
  const radius = rows * 0.32;
  const surface: {
    row: number;
    column: number;
    x: number;
    z: number;
    band: number;
    light: number;
  }[] = [];

  const rings: { row: number; column: number; phase: number; glyph: string }[] = [];

  const cells = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const x = ((column - (columns - 1) / 2) * 0.57) / radius;
      const y = (row - (rows - 1) / 2) / radius;
      const distance = x * x + y * y;
      const ringX = x * cosTilt - y * sinTilt;
      const ringY = x * sinTilt + y * cosTilt;
      const orbit = Math.hypot(ringX / ringRadius.major, ringY / ringRadius.minor);

      if ((distance >= 1 || ringY > 0) && Math.abs(orbit - 1) < 0.048) {
        const glyph = (row + column) % 4 === 0 ? "+" : ".";
        rings.push({
          row,
          column,
          phase: Math.atan2(ringY / ringRadius.minor, ringX / ringRadius.major),
          glyph
        });
        return glyph;
      }

      if (distance < 1) {
        const z = Math.sqrt(1 - distance);
        const light = -0.57 * x - 0.51 * y + 0.64 * z;
        const band = 29 * y;
        const initial = Math.floor(
          (light + Math.sin(band + 5 * x + 4 * z) * 0.16 + 0.17) * shade.length
        );
        // Fix the silhouette, including its shadow edge, from the approved static frame.
        if (initial < 0) return " ";
        surface.push({ row, column, x, z, band, light });
        return shade[Math.min(shade.length - 1, initial)];
      }

      if (!includeStars) return " ";

      const star = (column * 37 + row * 61 + column * row * 7) % 283;
      return star === 0 ? "+" : star < 4 ? "." : " ";
    })
  );

  return (rotation: number, ringPhase?: number) => {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    // Rotate the surface coordinates, while lighting and rings stay stationary.
    const xFactor = 5 * cos - 4 * sin;
    const zFactor = 5 * sin + 4 * cos;
    for (const { row, column, x, z, band, light } of surface) {
      const texture = Math.sin(band + xFactor * x + zFactor * z) * 0.16;
      const index = Math.floor((light + texture + 0.17) * shade.length);
      cells[row][column] = shade[Math.max(0, Math.min(shade.length - 1, index))];
    }
    for (const { row, column, phase, glyph } of rings) {
      const wave = ringPhase === undefined ? 0 : Math.cos(phase * 2 - ringPhase);
      cells[row][column] = wave > 0.94 ? "+" : glyph;
    }
    return cells.map((row) => row.join(""));
  };
}

const starGlyphs = [".", ":", "+", "*"] as const;

function scatter(seed: number) {
  const mixed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return (
    ((Math.imul(mixed ^ (mixed >>> 16), 0x45d9f3b) ^ (mixed >>> 15)) >>> 0) / 2 ** 32
  );
}

export function createStarfield(width: number, height: number) {
  const columns = Math.max(1, Math.ceil(width / 96));
  const rows = Math.max(1, Math.ceil(height / 86));

  return Array.from({ length: columns * rows }, (_, index) => {
    const seed = index * 7 + 1;
    const brightness = scatter(seed + 1);
    const tone =
      brightness < 0.42 ? 0 : brightness < 0.79 ? 1 : brightness < 0.95 ? 2 : 3;

    return {
      id: index,
      x: (((index % columns) + 0.1 + scatter(seed + 2) * 0.8) / columns) * 100,
      y: ((Math.floor(index / columns) + 0.1 + scatter(seed + 3) * 0.8) / rows) * 100,
      glyph: starGlyphs[tone],
      tone,
      density: scatter(seed),
      twinkle:
        scatter(seed + 4) < 0.24
          ? { duration: 8 + scatter(seed + 5) * 9, phase: scatter(seed + 6) }
          : undefined
    };
  }).filter(({ density }) => density < 0.82);
}

const renderDesktopOrbit = createOrbitalRenderer(100, 43, false);
export const renderOrbitalWallpaper = (rotation = 0, ringPhase?: number) =>
  renderDesktopOrbit(rotation, ringPhase).join("\n");
export const orbitalWallpaper = renderOrbitalWallpaper();
export const orbitalBootMark = createOrbitalFrame(54, 23).join("\n");
