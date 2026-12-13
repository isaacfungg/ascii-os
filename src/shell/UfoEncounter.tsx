import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./easter-eggs.css";

interface Point {
  x: number;
  y: number;
}

export interface NekoAbduction {
  x: number;
  y: number;
  source: Point;
  destination: Point;
  phase: "hover" | "lift" | "abducted" | "return" | "landed";
  duration: number;
}

interface Flight {
  lane: number;
  reverse: boolean;
  duration: number;
}

interface Encounter {
  start: Point;
  hover: Point;
  landing: Point;
  desktop: Point & { width: number };
  saucerWidth: number;
  reverse: boolean;
  phase: NekoAbduction["phase"];
  duration: number;
}

const saucer = ["  .---.  ", "=/_____\\=", "  '---'  "].join("\n");
const random = (min: number, max: number) => min + Math.random() * (max - min);

const phases = [
  ["hover", 1250],
  ["lift", 1250],
  ["abducted", 4000],
  ["return", 1250],
  ["landed", 1200]
] as const;

export default function UfoEncounter({
  enabled,
  scale,
  onAbduction
}: {
  enabled: boolean;
  scale: number;
  onAbduction: (event: NekoAbduction | undefined) => void;
}) {
  const [flight, setFlight] = useState<Flight>();
  const [encounter, setEncounter] = useState<Encounter>();
  const busy = useRef(false);
  const next = useRef(0);
  const end = useRef(0);
  const phaseTimer = useRef(0);
  const scheduleNext = useRef<() => void>();

  useEffect(() => {
    let first = true;
    const clearEncounter = () => {
      window.clearTimeout(next.current);
      window.clearTimeout(end.current);
      window.clearTimeout(phaseTimer.current);
      busy.current = false;
    };
    const schedule = () => {
      const delay = first ? random(28_000, 55_000) : random(75_000, 135_000);
      first = false;
      next.current = window.setTimeout(() => {
        const duration = random(11, 15);
        setFlight({ lane: random(11, 18), reverse: Math.random() > 0.5, duration });
        end.current = window.setTimeout(() => {
          setFlight(undefined);
          schedule();
        }, duration * 1000);
      }, delay);
    };
    scheduleNext.current = schedule;
    const sync = () => {
      clearEncounter();
      setFlight(undefined);
      setEncounter(undefined);
      onAbduction(undefined);
      if (enabled && !document.hidden) schedule();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      clearEncounter();
      scheduleNext.current = undefined;
    };
  }, [enabled, onAbduction, scale]);

  return (
    <>
      {enabled && flight && !encounter && (
        <button
          className="os-ufo"
          type="button"
          aria-label="Investigate unidentified spacecraft"
          style={
            {
              "--ufo-lane": `${flight.lane}%`,
              "--ufo-duration": `${flight.duration}s`,
              "--ufo-direction": flight.reverse ? "reverse" : "normal"
            } as CSSProperties
          }
          onClick={(event) => {
            if (busy.current) return;
            const desktop = event.currentTarget.closest(".os-desktop");
            if (!desktop) return;
            busy.current = true;
            const area = desktop.getBoundingClientRect();
            const box = event.currentTarget.getBoundingClientRect();
            const start = { x: box.x + box.width / 2, y: box.bottom };
            const pet = (
              desktop.querySelector("#neko-roaming") ??
              desktop.querySelector(".neko-workspace:not([hidden]) .neko-pet-button")
            )?.getBoundingClientRect();
            const landing = pet
              ? { x: pet.x + pet.width / 2, y: pet.y + pet.height / 2 }
              : { x: start.x, y: Math.min(area.bottom - 45, start.y + 180) };
            const hover = {
              x: Math.max(
                area.left + box.width / 2,
                Math.min(area.right - box.width / 2, landing.x)
              ),
              y: Math.max(area.top + box.height + 5, landing.y - 126 * scale)
            };
            const source = landing;
            const destination = landing;
            const scene = {
              start,
              hover,
              landing,
              desktop: { x: area.left, y: area.top, width: area.width },
              saucerWidth: box.width,
              reverse: flight.reverse
            };
            window.clearTimeout(end.current);
            setFlight(undefined);

            const advance = (index: number) => {
              const stage = phases[index];
              if (!stage) {
                setEncounter(undefined);
                busy.current = false;
                onAbduction(undefined);
                scheduleNext.current?.();
                return;
              }
              const [phase, duration] = stage;
              setEncounter({ ...scene, phase, duration });
              onAbduction({ ...hover, source, destination, phase, duration });
              phaseTimer.current = window.setTimeout(() => advance(index + 1), duration);
            };
            advance(0);
          }}
        >
          <span aria-hidden="true">{saucer}</span>
        </button>
      )}
      {enabled && encounter && <EncounterVisual encounter={encounter} scale={scale} />}
    </>
  );
}

function EncounterVisual({ encounter, scale }: { encounter: Encounter; scale: number }) {
  const { hover, landing, desktop, start, reverse, phase, duration } = encounter;
  const x = (hover.x - desktop.x) / scale;
  const y = (hover.y - desktop.y) / scale;
  const targetX = (landing.x - desktop.x) / scale;
  const targetY = (landing.y - desktop.y) / scale;
  const padding = encounter.saucerWidth / scale;
  const leftExit = -x - padding;
  const rightExit = desktop.width / scale - x + padding;

  return (
    <div
      className="os-ufo-encounter"
      data-phase={phase}
      style={
        {
          "--ufo-x": `${x}px`,
          "--ufo-y": `${y}px`,
          "--ufo-from-x": `${(start.x - hover.x) / scale}px`,
          "--ufo-from-y": `${(start.y - hover.y) / scale}px`,
          "--ufo-depart-x": `${reverse ? leftExit : rightExit}px`,
          "--ufo-return-x": `${reverse ? rightExit : leftExit}px`,
          "--ufo-stage-duration": `${duration}ms`,
          "--ufo-beam-radius": `${Math.hypot(targetX - x, targetY - y) + 30}px`
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span className="os-ufo-captured">{saucer}</span>
      <svg className="os-ufo-beam" aria-hidden="true">
        <g>
          <path
            d={`M ${x - 7} ${y} L ${targetX - 22} ${targetY + 10} H ${targetX + 22} L ${x + 7} ${y} Z`}
          />
          <line x1={x} y1={y} x2={targetX} y2={targetY} />
        </g>
      </svg>
    </div>
  );
}
