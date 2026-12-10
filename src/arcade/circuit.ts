import type { ArcadeFrame, ArcadeGame, ArcadeInput } from "./session.js";

const board = [
  "###################",
  "#S..R..A..........#",
  "#################.#",
  "#.................#",
  "#.#################",
  "#...R...B........E#",
  "###################"
];

const directions = [
  ["up", 0, -1],
  ["down", 0, 1],
  ["left", -1, 0],
  ["right", 1, 0]
] as const;

function createCircuitRound() {
  let x = 1;
  let y = 1;
  let signal = false;
  let moves = 0;
  let finished = false;
  let direction: ArcadeInput | undefined;
  let repeatIn = 0;
  let actionHeld = false;
  let status = "Reach the exit E.";
  const relays = new Set<string>();

  const frame = (): ArcadeFrame => ({
    screen: [
      `SIGNAL ${signal ? "A" : "B"}  RELAYS ${relays.size}/2`,
      ...board.map((row, rowIndex) =>
        Array.from(row, (cell, colIndex) => {
          if (colIndex === x && rowIndex === y) return "@";
          if (cell === "S") return ".";
          if (cell === "R" && relays.has(`${colIndex},${rowIndex}`)) return "r";
          if ((cell === "A" && signal) || (cell === "B" && !signal)) return ":";
          return cell;
        }).join("")
      ),
      status,
      "A/Space on R: switch"
    ].join("\n"),
    score: relays.size * 100 + (finished ? Math.max(100, 500 - moves * 5) : 0),
    ...(finished ? { finished: true } : {})
  });

  return {
    initial: frame(),
    step(elapsedMs: number, held: ReadonlySet<ArcadeInput>) {
      if (finished) return frame();

      const action = held.has("action");
      if (action && !actionHeld) {
        if (board[y][x] === "R") {
          signal = !signal;
          relays.add(`${x},${y}`);
          status = `Signal ${signal ? "A" : "B"} on.`;
        } else {
          status = "Stand on a relay (R).";
        }
      }
      actionHeld = action;

      const move = directions.find(([key]) => held.has(key));
      if (!move) {
        direction = undefined;
        return frame();
      }
      const [key, dx, dy] = move;
      repeatIn = direction === key ? repeatIn - elapsedMs : 0;
      direction = key;
      if (repeatIn > 0) return frame();
      repeatIn = 145;

      const cell = board[y + dy]?.[x + dx];
      if (!cell || cell === "#") return frame();
      if ((cell === "A" && !signal) || (cell === "B" && signal)) {
        status = `Gate ${cell} is locked.`;
        return frame();
      }
      x += dx;
      y += dy;
      moves++;
      if (cell === "E") {
        finished = true;
        status = "CIRCUIT COMPLETE";
      } else {
        status = cell === "R" ? "Relay ready." : "Route to the exit E.";
      }
      return frame();
    }
  };
}

export const circuitGame: ArcadeGame = { createRound: createCircuitRound };
