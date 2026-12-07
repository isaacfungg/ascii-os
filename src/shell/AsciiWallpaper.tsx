import { memo, useMemo, useState, type CSSProperties } from "react";
import { createStarfield, orbitalWallpaper } from "./wallpaper";

export default memo(function AsciiWallpaper({
  width,
  height,
  interactive = false,
  showPlanet = true
}: {
  width: number;
  height: number;
  interactive?: boolean;
  showPlanet?: boolean;
}) {
  const [burst, setBurst] = useState<{ x: number; y: number; key: number }>();
  const stars = useMemo(() => createStarfield(width, height), [width, height]);

  return (
    <div
      className="os-wallpaper"
      aria-hidden="true"
      data-interactive={interactive}
      onPointerMove={
        interactive && showPlanet
          ? (event) => {
              if (
                event.pointerType === "touch" ||
                document.documentElement.dataset.motion !== "full"
              )
                return;
              const layer = event.currentTarget;
              const bounds = layer.getBoundingClientRect();
              layer.style.setProperty(
                "--planet-x",
                `${Math.round(((event.clientX - bounds.left) / bounds.width - 0.5) * 8)}px`
              );
              layer.style.setProperty(
                "--planet-y",
                `${Math.round(((event.clientY - bounds.top) / bounds.height - 0.5) * 6)}px`
              );
            }
          : undefined
      }
      onPointerLeave={
        interactive
          ? (event) => {
              event.currentTarget.style.removeProperty("--planet-x");
              event.currentTarget.style.removeProperty("--planet-y");
            }
          : undefined
      }
      onClick={
        interactive
          ? (event) => {
              if (
                document.documentElement.dataset.motion !== "full" ||
                !matchMedia("(pointer: fine) and (hover: hover)").matches
              )
                return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const x = event.clientX - bounds.left;
              const y = event.clientY - bounds.top;
              const star = stars.find(
                (entry) =>
                  Math.hypot(
                    x - (entry.x * bounds.width) / 100,
                    y - (entry.y * bounds.height) / 100
                  ) <= 12
              );
              if (star)
                setBurst((previous) => ({
                  x: star.x,
                  y: star.y,
                  key: (previous?.key ?? 0) + 1
                }));
            }
          : undefined
      }
    >
      <svg className="os-wallpaper-stars" focusable="false">
        {stars.map(({ id, glyph, tone, x, y, twinkle }) => (
          <text
            key={id}
            x={`${x}%`}
            y={`${y}%`}
            data-tone={tone}
            data-twinkle={twinkle && interactive ? "" : undefined}
            style={
              twinkle && interactive
                ? {
                    animationDuration: `${twinkle.duration}s`,
                    animationDelay: `${-twinkle.duration * twinkle.phase}s`
                  }
                : undefined
            }
          >
            {glyph}
          </text>
        ))}
      </svg>
      {showPlanet && <pre className="os-wallpaper-planet">{orbitalWallpaper}</pre>}
      {burst && (
        <span
          key={burst.key}
          className="ascii-star-burst"
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
        >
          {[".", "+", "*", ":", "+", "."].map((glyph, index) => (
            <span
              key={index}
              style={{ "--particle-angle": `${index * 60}deg` } as CSSProperties}
            >
              {glyph}
            </span>
          ))}
        </span>
      )}
    </div>
  );
});
