const columns = 18;
const rows = 7;

export function createFrequencyBands(sampleRate: number, fftSize: number) {
  const binWidth = sampleRate / fftSize;
  const highest = Math.min(9000, sampleRate / 2);
  const edge = (index: number) =>
    Math.floor((55 * (highest / 55) ** (index / columns)) / binWidth);

  return Array.from({ length: columns }, (_, index) => ({
    start: edge(index),
    end: Math.max(edge(index) + 1, edge(index + 1))
  }));
}

export function renderSpectrum(
  data: Uint8Array,
  bands: ReturnType<typeof createFrequencyBands>
) {
  const levels = bands.map(({ start, end }) => {
    let energy = 0;
    for (let index = start; index < end; index += 1) energy += data[index] ?? 0;
    return Math.round((energy / (end - start) / 255) * rows);
  });

  return Array.from({ length: rows }, (_, row) =>
    levels
      .map((level) => (level >= rows - row ? (level === rows - row ? "==" : "##") : "  "))
      .join(" ")
  ).join("\n");
}

export const quietSpectrum = Array.from({ length: rows }, () =>
  Array.from({ length: columns }, () => "  ").join(" ")
).join("\n");
