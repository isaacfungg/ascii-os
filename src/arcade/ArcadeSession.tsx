import { useEffect, useRef, useState } from "react";
import { BracketButton } from "~/shell/AsciiUI";
import {
  arcadeInputs,
  inputForKey,
  startArcadeSession,
  type ArcadeGame,
  type ArcadeInput
} from "./session";

const symbols = { up: "↑", down: "↓", left: "←", right: "→", action: "A" } as const;

export function ArcadeSession({
  game,
  hidden,
  instructions,
  onExit,
  onScore
}: {
  game: ArcadeGame;
  hidden: boolean;
  instructions: string;
  onExit: () => void;
  onScore: (score: number) => void;
}) {
  const [run, setRun] = useState(() => startArcadeSession(game));
  const [frame, setFrame] = useState(run.frame);
  const [phase, setPhase] = useState(run.phase);
  const stage = useRef<HTMLDivElement>(null);
  const held = useRef(new Set<ArcadeInput>());
  const taps = useRef(new Set<ArcadeInput>());
  const report = useRef(onScore);
  report.current = onScore;

  const pause = () => {
    held.current.clear();
    taps.current.clear();
    run.pause();
    setPhase(run.phase);
  };
  const restart = () => {
    held.current.clear();
    taps.current.clear();
    const next = startArcadeSession(game);
    setRun(next);
    setFrame(next.frame);
    setPhase(next.phase);
    stage.current?.focus();
  };
  const togglePause = () => {
    if (phase === "playing") {
      pause();
    } else if (!hidden) {
      run.resume();
      setPhase(run.phase);
      stage.current?.focus();
    }
  };

  useEffect(() => {
    stage.current?.focus();
  }, []);

  useEffect(() => {
    const suspend = () => {
      if (!hidden && !document.hidden) return;
      held.current.clear();
      taps.current.clear();
      run.pause();
      setPhase(run.phase);
    };
    suspend();
    document.addEventListener("visibilitychange", suspend);
    return () => document.removeEventListener("visibilitychange", suspend);
  }, [hidden, run]);

  useEffect(() => {
    if (hidden || phase !== "playing") return;
    let handle: number;
    let previous = performance.now();
    const update = (time: number) => {
      if (run.phase !== "playing") return;
      if (time - previous >= 1000 / 30) {
        const inputs = taps.current.size
          ? new Set([...held.current, ...taps.current])
          : held.current;
        taps.current.clear();
        const next = run.tick(time - previous, inputs);
        previous = time;
        setFrame(next);
        if (run.phase !== "playing") {
          setPhase(run.phase);
          report.current(next.score);
          return;
        }
      }
      handle = requestAnimationFrame(update);
    };
    handle = requestAnimationFrame(update);
    return () => cancelAnimationFrame(handle);
  }, [hidden, phase, run]);

  return (
    <div
      className="arcade-session"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          held.current.clear();
          taps.current.clear();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onExit();
        } else if (event.key.toLowerCase() === "p" && !event.repeat) {
          togglePause();
        } else if (event.target === stage.current && phase === "playing") {
          const control = inputForKey(event.key);
          if (control) {
            event.preventDefault();
            held.current.add(control);
            taps.current.add(control);
          }
        }
      }}
      onKeyUp={(event) => {
        const control = inputForKey(event.key);
        if (control) held.current.delete(control);
      }}
    >
      <div className="arcade-session-bar">
        <span>Score {frame.score}</span>
        <div className="arcade-actions">
          <BracketButton onClick={togglePause} disabled={phase === "finished"}>
            {phase === "paused" ? "Resume" : "Pause"}
          </BracketButton>
          <BracketButton onClick={restart}>Restart</BracketButton>
          <BracketButton onClick={onExit}>Exit</BracketButton>
        </div>
      </div>
      <p className="arcade-instructions">{instructions}</p>
      <div
        ref={stage}
        className="arcade-stage"
        tabIndex={0}
        role="region"
        aria-label="Game screen. Use arrows or WASD to move, space to act."
      >
        <pre>{frame.screen}</pre>
        {phase !== "playing" && (
          <span role="status">{phase === "paused" ? "Paused" : "Round complete"}</span>
        )}
      </div>
      <div
        className="arcade-actions arcade-touch"
        role="group"
        aria-label="Touch controls"
      >
        {arcadeInputs.map((input) => (
          <BracketButton
            key={input}
            aria-label={input}
            disabled={phase !== "playing"}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              taps.current.add(input);
              held.current.add(input);
            }}
            onLostPointerCapture={() => held.current.delete(input)}
            onPointerUp={() => held.current.delete(input)}
            onPointerCancel={() => held.current.delete(input)}
          >
            {symbols[input]}
          </BracketButton>
        ))}
      </div>
    </div>
  );
}
