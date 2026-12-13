import { useCallback, useEffect, useRef, type RefObject } from "react";
import { resolveAnimationMode } from "./animation-mode";
import { useAnimationPreferences } from "./animation-preferences";
import { projectOrbit, ringRadius, ringTilt } from "./solar-orbit";
import { renderOrbitalWallpaper } from "./wallpaper";

const turn = Math.PI * 2;
const random = (min: number, max: number) => min + Math.random() * (max - min);

const flyby = {
  meteor: {
    first: [8, 16],
    delay: [10, 19],
    duration: [0.85, 1.7],
    trail: [4, 11],
    glyph: "*"
  },
  comet: {
    first: [31, 52],
    delay: [58, 106],
    duration: [4, 7],
    trail: [7, 14],
    glyph: "o"
  },
  craft: {
    first: [47, 68],
    delay: [55, 100],
    duration: [12, 19],
    trail: [0, 0],
    glyph: "<+>"
  }
} as const;

type Flyby = keyof typeof flyby;

export function useSolarMotion(
  planet: RefObject<HTMLPreElement>,
  orbit: RefObject<HTMLDivElement>,
  sky: RefObject<HTMLDivElement>,
  enabled: boolean,
  showPlanet: boolean,
  paused: boolean
) {
  const configureMotion = useRef<(paused: boolean) => void>();
  const pauseState = useRef(paused);
  useEffect(() => {
    pauseState.current = paused;
    configureMotion.current?.(paused);
  }, [paused]);

  const angle = useRef(0);
  const elapsedOrbit = useRef(0);
  const respawnAt = useRef(new Map<string, number>());
  const destroySatellite = useCallback((satellite: HTMLButtonElement) => {
    const id = satellite.dataset.satelliteId;
    if (!id || satellite.dataset.orbitVisible !== "true") return false;

    respawnAt.current.set(id, elapsedOrbit.current + random(19, 34));
    satellite.dataset.orbitVisible = "false";
    satellite.style.opacity = "0";
    return true;
  }, []);
  const preference = useAnimationPreferences((state) => state.preference);

  useEffect(() => {
    if (!enabled || !sky.current) return;

    const globe = planet.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const satellites = Array.from(
      orbit.current?.querySelectorAll<HTMLElement>("[data-orbit]") ?? [],
      (node, index) => {
        const ring = node.dataset.orbit === "ring";
        return {
          node,
          ring,
          offset: index * 0.81 + random(-0.26, 0.26),
          speed: ring ? random(0.07, 0.115) : random(0.07, 0.135) * (index % 2 ? -1 : 1),
          major: ring ? ringRadius.major : random(1.22, 1.52),
          minor: ring ? ringRadius.minor : random(0.58, 0.83),
          tilt: ring ? ringTilt : random(-0.4, 0.45)
        };
      }
    );
    const travellers = Array.from(
      sky.current.querySelectorAll<HTMLElement>("[data-flyby]"),
      (node) => {
        const type = node.dataset.flyby as Flyby;
        const { first } = flyby[type];
        return {
          node,
          type,
          next: random(first[0], first[1]),
          flight: undefined as
            | undefined
            | {
                reversed: boolean;
                started: number;
                duration: number;
                startY: number;
                endY: number;
              }
        };
      }
    );
    let time = 0;
    let nextFlyby = 0;
    let lastFrame = -1;
    let timer: number | undefined;

    const hideObjects = () => {
      for (const { node } of [...satellites, ...travellers]) node.style.opacity = "0";
      for (const { node, ring } of satellites) {
        if (!ring) node.dataset.orbitVisible = "false";
      }
    };

    const render = (mode: "full" | "subtle", elapsed: number) => {
      time += elapsed;
      elapsedOrbit.current += elapsed;

      if (showPlanet && globe && time - lastFrame >= 0.095) {
        const period = mode === "full" ? 450 : 750;
        angle.current =
          (angle.current + (turn * (lastFrame < 0 ? 0 : time - lastFrame)) / period) %
          turn;
        lastFrame = time;
        globe.textContent = renderOrbitalWallpaper(
          angle.current,
          time * (mode === "full" ? 0.25 : 0.13)
        );
      }

      for (const satellite of satellites) {
        const { node, ring, speed, major, minor, tilt } = satellite;
        const id = node.dataset.satelliteId;
        const respawn = id ? respawnAt.current.get(id) : undefined;
        if (respawn !== undefined) {
          if (elapsedOrbit.current < respawn) continue;
          if (id) respawnAt.current.delete(id);
          // Launch the replacement at a visible point on its orbit.
          satellite.offset =
            random(0.1, Math.PI - 0.1) - speed * time * (mode === "full" ? 1 : 0.55);
        }
        const phase = satellite.offset + speed * time * (mode === "full" ? 1 : 0.55);
        const { x, y, occluded } = projectOrbit(phase, major, minor, tilt);
        // The wallpaper uses 100 columns, 43 rows, and a 0.57 cell aspect correction.
        node.style.left = `${50 + (x * 43 * 0.32) / 0.57}%`;
        node.style.top = `${50 + y * 32}%`;
        node.style.opacity = occluded
          ? "0"
          : ring
            ? String(0.32 + 0.08 * Math.sin(phase * 2 - time * 0.25))
            : ".78";
        if (!ring) node.dataset.orbitVisible = String(!occluded);
      }

      for (const traveller of travellers) {
        const { node, type, next } = traveller;
        if (mode === "subtle" && traveller !== travellers[0]) continue;
        if (time < next) continue;
        const config = flyby[type];
        if (!traveller.flight) {
          if (time < nextFlyby) continue;
          const reversed = Math.random() < 0.5;
          const startY = random(7, 63);
          traveller.flight = {
            reversed,
            started: time,
            startY,
            endY: Math.max(4, Math.min(86, startY + random(-38, 38))),
            duration: random(config.duration[0], config.duration[1])
          };
          // Reserve the sky for this pass and a quiet gap before the next launch.
          nextFlyby = time + traveller.flight.duration + random(3.5, 7);
          const count = Math.floor(random(config.trail[0], config.trail[1] + 1));
          node.style.setProperty(
            "--trail",
            `"${Array.from({ length: count }, (_, i) => (i < count / 3 ? "-" : i < count * 0.65 ? ":" : ".")).join("")}"`
          );
          node.dataset.direction = reversed ? "left" : "right";
          node.textContent = config.glyph;
        }

        const { reversed, started, startY, endY, duration } = traveller.flight;
        const progress = (time - started) / duration;
        if (progress >= 1) {
          node.style.opacity = "0";
          traveller.flight = undefined;
          traveller.next =
            time + random(config.delay[0], config.delay[1]) * (mode === "subtle" ? 2 : 1);
          continue;
        }

        const x = -8 + 116 * (reversed ? 1 - progress : progress);
        node.style.left = `${x}%`;
        node.style.top = `${startY + (endY - startY) * progress}%`;
        node.style.opacity = String(
          Math.min(1, progress * 9, (1 - progress) * 4) * (type === "craft" ? 0.48 : 0.85)
        );
      }
    };

    const configure = (isPaused: boolean) => {
      window.clearInterval(timer);
      const mode = resolveAnimationMode(preference, reduced.matches);
      if (mode === "off") {
        hideObjects();
        return;
      }
      if (document.hidden || isPaused) {
        hideObjects();
        return;
      }

      const interval = mode === "full" ? 67 : 160;
      render(mode, 0);
      timer = window.setInterval(() => render(mode, interval / 1000), interval);
    };

    const sync = () => configure(pauseState.current);
    configureMotion.current = configure;
    sync();
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      configureMotion.current = undefined;
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      hideObjects();
    };
  }, [enabled, orbit, planet, preference, showPlanet, sky]);

  return destroySatellite;
}
