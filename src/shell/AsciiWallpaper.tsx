import { memo, useMemo } from "react";
import { createStarfield, orbitalWallpaper } from "./wallpaper";

export default memo(function AsciiWallpaper({
  width,
  height
}: {
  width: number;
  height: number;
}) {
  const stars = useMemo(() => createStarfield(width, height), [width, height]);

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
});
