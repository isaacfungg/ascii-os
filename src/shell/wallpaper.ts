const shade = ".:-=+*#%@";
const cosTilt = Math.cos(0.32);
const sinTilt = Math.sin(0.32);

interface OrbitalFrameOptions {
  includeStars?: boolean;
  rotation?: number;
}

export function createOrbitalFrame(
  columns: number,
  rows: number,
  { includeStars = true, rotation = 0 }: OrbitalFrameOptions = {}
): string[] {
  const radius = rows * 0.32;
  const cosRotation = Math.cos(rotation);
  const sinRotation = Math.sin(rotation);

  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const x = ((column - (columns - 1) / 2) * 0.57) / radius;
      const y = (row - (rows - 1) / 2) / radius;
      const distance = x * x + y * y;
      const ringX = x * cosTilt - y * sinTilt;
      const ringY = x * sinTilt + y * cosTilt;
      const orbit = Math.hypot(ringX / 1.74, ringY / 0.47);

      if ((distance >= 1 || ringY > 0) && Math.abs(orbit - 1) < 0.048) {
        return (row + column) % 4 === 0 ? "+" : ".";
      }

      if (distance < 1) {
        const z = Math.sqrt(1 - distance);
        const light = -0.57 * x - 0.51 * y + 0.64 * z;
        const surfaceX = x * cosRotation + z * sinRotation;
        const surfaceZ = z * cosRotation - x * sinRotation;
        const texture = Math.sin(29 * y + 5 * surfaceX + 4 * surfaceZ) * 0.16;
        const index = Math.floor((light + texture + 0.17) * shade.length);
        return index < 0 ? " " : shade[Math.min(shade.length - 1, index)];
      }

      if (!includeStars) return " ";

      const star = (column * 37 + row * 61 + column * row * 7) % 283;
      return star === 0 ? "+" : star < 4 ? "." : " ";
    }).join("")
  );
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

export const orbitalWallpaper = createOrbitalFrame(100, 43, { includeStars: false }).join(
  "\n"
);
export const orbitalBootMark = createOrbitalFrame(54, 23).join("\n");
