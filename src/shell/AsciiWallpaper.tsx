import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useVisualPreferences } from "./animation-preferences";
import { useSolarMotion } from "./use-solar-motion";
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

  const effects = useVisualPreferences((state) => state.desktopEffects);
  const motion = interactive && effects;
  const planet = useRef<HTMLPreElement>(null);
  const sky = useRef<SVGSVGElement>(null);
  const flybys = useRef<HTMLDivElement>(null);
  const orbit = useRef<HTMLDivElement>(null);
  const pointerFrame = useRef(0);
  useSolarMotion(planet, orbit, flybys, motion, showPlanet);

  useEffect(() => () => cancelAnimationFrame(pointerFrame.current), [motion]);

  return (
    <div
      className="os-wallpaper"
      aria-hidden="true"
      data-interactive={interactive}
      data-effects={motion}
      onPointerMove={
        motion
          ? (event) => {
              const mode = document.documentElement.dataset.motion;
              if (event.pointerType === "touch" || mode === "off" || document.hidden)
                return;

              const layer = event.currentTarget;
              const { clientX, clientY } = event;
              cancelAnimationFrame(pointerFrame.current);
              pointerFrame.current = requestAnimationFrame(() => {
                const bounds = layer.getBoundingClientRect();
                const x = (clientX - bounds.left) / bounds.width - 0.5;
                const y = (clientY - bounds.top) / bounds.height - 0.5;
                layer.style.setProperty("--stars-x", `${(x * 12).toFixed(1)}px`);
                layer.style.setProperty("--stars-y", `${(y * 8).toFixed(1)}px`);
                layer.style.setProperty("--planet-x", `${(x * 8).toFixed(1)}px`);
                layer.style.setProperty("--planet-y", `${(y * 6).toFixed(1)}px`);
              });
            }
          : undefined
      }
      onPointerLeave={
        motion
          ? (event) => {
              cancelAnimationFrame(pointerFrame.current);
              const { style } = event.currentTarget;
              for (const name of ["--stars-x", "--stars-y", "--planet-x", "--planet-y"])
                style.removeProperty(name);
            }
          : undefined
      }
      onClick={
        motion
          ? (event) => {
              if (
                document.documentElement.dataset.motion !== "full" ||
                !matchMedia("(pointer: fine) and (hover: hover)").matches
              )
                return;
              const bounds = sky.current?.getBoundingClientRect();
              if (!bounds) return;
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
      <svg className="os-wallpaper-stars" ref={sky} focusable="false">
        {stars.map(({ id, glyph, tone, x, y, twinkle }) => (
          <text
            key={id}
            x={`${x}%`}
            y={`${y}%`}
            data-tone={tone}
            data-twinkle={twinkle && motion ? "" : undefined}
            style={
              twinkle && motion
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
      {motion && (
        <div className="os-celestial-flybys" ref={flybys}>
          <span data-flyby="meteor" />
          <span data-flyby="comet" />
          <span data-flyby="craft" />
        </div>
      )}
      {showPlanet && (
        <div className="os-wallpaper-orbit">
          <pre className="os-wallpaper-planet" ref={planet}>
            {orbitalWallpaper}
          </pre>
          {motion && (
            <div className="os-orbit-objects" ref={orbit}>
              <span data-orbit="satellite">[-o-]</span>
              <span data-orbit="satellite">[+]</span>
              {Array.from({ length: 3 }, (_, index) => (
                <span key={index} data-orbit="ring">
                  +
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {motion && burst && (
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
