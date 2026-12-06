import { createStarfield, orbitalWallpaper } from "./wallpaper";

export default function AsciiWallpaper() {
  const { winWidth, winHeight } = useWindowSize();
  const stars = useMemo(
    () => createStarfield(winWidth, winHeight),
    [winWidth, winHeight]
  );

  return (
    <div className="os-wallpaper" aria-hidden="true">
      <svg className="os-wallpaper-stars" focusable="false">
        {stars.map(({ id, glyph, tone, x, y }) => (
          <text key={id} x={`${x}%`} y={`${y}%`} data-tone={tone}>
            {glyph}
          </text>
        ))}
      </svg>
      <pre className="os-wallpaper-planet">{orbitalWallpaper}</pre>
    </div>
  );
}
