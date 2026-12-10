export const arcadeInputs = ["up", "down", "left", "right", "action"] as const;
export type ArcadeInput = (typeof arcadeInputs)[number];

const keyInputs = new Map<string, ArcadeInput>([
  ["arrowup", "up"],
  ["w", "up"],
  ["arrowdown", "down"],
  ["s", "down"],
  ["arrowleft", "left"],
  ["a", "left"],
  ["arrowright", "right"],
  ["d", "right"],
  [" ", "action"]
]);

export function inputForKey(key: string) {
  return keyInputs.get(key.toLowerCase());
}

export interface ArcadeFrame {
  screen: string;
  score: number;
  finished?: true;
}

export interface ArcadeRound {
  initial: ArcadeFrame;
  step: (elapsedMs: number, held: ReadonlySet<ArcadeInput>) => ArcadeFrame;
}

export interface ArcadeGame {
  createRound: () => ArcadeRound;
}

export function startArcadeSession(game: ArcadeGame) {
  const round = game.createRound();
  let frame = round.initial;
  let phase: "playing" | "paused" | "finished" = "playing";
  return {
    get phase() {
      return phase;
    },
    get frame() {
      return frame;
    },
    tick(elapsed: number, held: ReadonlySet<ArcadeInput>) {
      if (phase !== "playing") return frame;
      frame = round.step(Math.min(50, Math.max(0, elapsed)), held);
      if (frame.finished) phase = "finished";
      return frame;
    },
    pause() {
      if (phase === "playing") phase = "paused";
    },
    resume() {
      if (phase === "paused") phase = "playing";
    }
  };
}
