import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent
} from "react";
import { useVisualPreferences } from "./animation-preferences";
import { getDesktopScale, viewportToDesktop } from "./desktop-scale";
import { useSolarMotion } from "./use-solar-motion";
import { createStarfield, orbitalWallpaper } from "./wallpaper";
import "./satellites.css";

const satelliteGlyphs = ["[-o-]", "[+]"] as const;
const explosionGlyphs = ["*", "+", ".", ":", "x", ".", "+", ":"] as const;

export default memo(function AsciiWallpaper({
  width,
  height,
  interactive = false,
  showPlanet = true,
  suspendEffects = false,
  occluded = false,
  onPlanetClick
}: {
  width: number;
  height: number;
  interactive?: boolean;
  showPlanet?: boolean;
  suspendEffects?: boolean;
  occluded?: boolean;
  onPlanetClick?: (center: { x: number; y: number }) => void;
}) {
  const [burst, setBurst] = useState<{ x: number; y: number; key: number }>();
  const [satelliteBursts, setSatelliteBursts] = useState<
    Array<{ x: number; y: number; id: number }>
  >([]);
  const burstId = useRef(0);
  const burstTimers = useRef(new Set<number>());
  const wallpaper = useRef<HTMLDivElement>(null);
  const stars = useMemo(() => createStarfield(width, height), [width, height]);

  const effects = useVisualPreferences((state) => state.desktopEffects);
  const motion = interactive && effects && !suspendEffects;
  const planet = useRef<HTMLPreElement>(null);
  const sky = useRef<SVGSVGElement>(null);
  const flybys = useRef<HTMLDivElement>(null);
  const orbit = useRef<HTMLDivElement>(null);
  const pointerFrame = useRef(0);
  const destroySatellite = useSolarMotion(
    planet,
    orbit,
    flybys,
    motion,
    showPlanet,
    occluded
  );

  const explodeSatellite = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const layer = wallpaper.current;
    const satellite = event.currentTarget;
    if (!layer) return;
    const origin = satellite.getBoundingClientRect();
    if (!destroySatellite(satellite)) return;
    const desktop = layer.getBoundingClientRect();
    const point = viewportToDesktop(
      { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 },
      desktop,
      getDesktopScale(layer)
    );
    const id = ++burstId.current;
    setSatelliteBursts((previous) => [...previous, { ...point, id }]);
    const timer = window.setTimeout(() => {
      burstTimers.current.delete(timer);
      setSatelliteBursts((previous) => previous.filter((entry) => entry.id !== id));
    }, 670);
    burstTimers.current.add(timer);
  };

  useEffect(() => () => cancelAnimationFrame(pointerFrame.current), [motion]);

  useEffect(() => {
    const timers = burstTimers.current;
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return (
    <div
      className="os-wallpaper"
      ref={wallpaper}
      aria-hidden={onPlanetClick || motion ? undefined : true}
      data-interactive={interactive}
      data-effects={motion}
      data-occluded={occluded}
      onPointerMove={
        motion && !occluded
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
        motion && !occluded
          ? (event) => {
              cancelAnimationFrame(pointerFrame.current);
              const { style } = event.currentTarget;
              for (const name of ["--stars-x", "--stars-y", "--planet-x", "--planet-y"])
                style.removeProperty(name);
            }
          : undefined
      }
      onClick={
        motion && !occluded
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
      <svg className="os-wallpaper-stars" ref={sky} focusable="false" aria-hidden="true">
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
        <div className="os-celestial-flybys" ref={flybys} aria-hidden="true">
          <span data-flyby="meteor" />
          <span data-flyby="comet" />
          <span data-flyby="craft" />
        </div>
      )}
      {showPlanet && (
        <div className="os-wallpaper-orbit">
          <pre className="os-wallpaper-planet" ref={planet} aria-hidden="true">
            {orbitalWallpaper}
          </pre>
          {onPlanetClick && (
            <button
              type="button"
              className="os-planet-trigger"
              aria-label="Inspect ASCII planet"
              disabled={suspendEffects}
              onClick={(event) => {
                event.stopPropagation();
                const box = event.currentTarget.getBoundingClientRect();
                onPlanetClick({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
              }}
            />
          )}
          {motion && (
            <div className="os-orbit-objects" ref={orbit}>
              {satelliteGlyphs.map((glyph, index) => (
                <button
                  key={glyph}
                  type="button"
                  className="os-orbit-satellite"
                  data-orbit="satellite"
                  data-satellite-id={String(index)}
                  aria-label={`Destroy orbiting satellite ${index + 1}`}
                  onClick={explodeSatellite}
                >
                  <span aria-hidden="true">{glyph}</span>
                </button>
              ))}
              {Array.from({ length: 3 }, (_, index) => (
                <span key={index} data-orbit="ring" aria-hidden="true">
                  +
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {satelliteBursts.map(({ x, y, id }) => (
        <span
          key={id}
          className="os-satellite-burst"
          style={{ left: x, top: y }}
          aria-hidden="true"
        >
          {explosionGlyphs.map((glyph, index) => {
            const angle = (index / explosionGlyphs.length) * Math.PI * 2;
            const radius = index % 2 ? 21 : 34;
            const style = {
              "--spark-x": `${Math.cos(angle) * radius}px`,
              "--spark-y": `${Math.sin(angle) * radius}px`
            } as CSSProperties;
            return (
              <span key={index} style={style}>
                {glyph}
              </span>
            );
          })}
        </span>
      ))}
      {motion && burst && (
        <span
          key={burst.key}
          className="ascii-star-burst"
          aria-hidden="true"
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
