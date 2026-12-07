const glyphs = {
  cat: "M2 1h2v1h1v1h1v2h4V3h1V2h1V1h2v5h1v2h1v4h-1v1h-1v1h-2v1H4v-1H2v-1H1v-1H0V8h1V6h1zm2 7v2h2V8zm6 0v2h2V8zm-3 3v1h2v-1z",
  heart: "M1 4h2V2h3v2h4V2h3v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z",
  food: "M4 4h2V2h4v2h2v2h2v4h1v4H1v-4h1V6h2zm0 4v2h8V8zm-1 4v1h10v-1z",
  toy: "M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2zm0 4v2h2V5zm2 2v2h2V7zm2 2v2h2V9z",
  clean: "M2 7h9v1h2v5h-2v1H2v-1H1V8h1zm1 3v2h8v-2zm8-9h2v2h2v2h-2v2h-2V5H9V3h2z",
  sleep: "M1 3h2v5h2V5h7v2h2v2h1v5h-2v-2H3v2H1zm4 4v1h3V7z",
  game: "M4 4h8v1h2v2h1v5h-3l-2-2H6l-2 2H1V7h1V5h2zm1 2v2H3v1h2v2h1V9h2V8H6V6zm5 1v2h2V7z",
  stats: "M1 13h14v2H1zm1-5h3v4H2zm5-4h3v8H7zm5-3h3v11h-3z",
  bag: "M5 1h6v3h4v11H1V4h4zm2 2v1h2V3zM3 6v2h4v1h2V8h4V6zm0 4v3h10v-3z",
  bow: "M1 3h3v2h2v1h4V5h2V3h3v10h-3v-2h-2v-1H6v1H4v2H1zm2 3v4h2V8H4V6zm9 0v2h-1v2h2V6z",
  inverted:
    "M2 2h2v1h1v2h6V3h1V2h2v5h1v5h-2v2H3v-2H1V7h1zm2 6v2h2V8zm6 0v2h2V8zm-3 3v1h2v-1z",
  grid: "M3 1h10v1h2v12h-2v1H3v-1H1V2h2zm0 3v7h10V4zm2 1h2v2H5zm4 0h2v2H9zm-4 3h2v2H5zm4 0h2v2H9zm-2 4v2h2v-2z",
  trophy: "M4 2h8v1h3v5h-2v2h-3v2h3v2H3v-2h3v-2H3V8H1V3h3zm-1 3v2h1V5zm9 0v2h1V5z",
  coin: "M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm1 2v1H4v2H3v4h1v2h2v1h4v-1h2v-2h1V6h-1V4h-2V3zm1 2h2v6H7z",
  fold: "M2 2h12v2H2zm0 3h12v9H2zm2 2v5h8V7zm2 1h4v1H6z"
} as const;

export type NekoGlyph = keyof typeof glyphs;

export function NekoPixel({
  glyph,
  className = "neko-pixel"
}: {
  glyph: NekoGlyph;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path d={glyphs[glyph]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export function NekoBar({ value, segments = 5 }: { value: number; segments?: number }) {
  return (
    <span className="neko-pixel-bar" aria-hidden="true">
      {Array.from({ length: segments }, (_, index) => (
        <i key={index} data-filled={index < Math.round((value * segments) / 100)} />
      ))}
    </span>
  );
}
