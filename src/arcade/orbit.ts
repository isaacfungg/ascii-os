import type { ArcadeFrame, ArcadeGame } from "./session.js";

const columns = 26;
const rows = 7;
const tickMs = 100;
const lanes = [1, 5, 3, 0, 6, 2, 4] as const;
const shieldCapacity = 2;

interface Contact {
  x: number;
  y: number;
  symbol: "#" | "+";
}

const clamp = (value: number, length: number) => Math.max(0, Math.min(length - 1, value));

export const orbitGame: ArcadeGame = {
  createRound() {
    let ship = { x: 3, y: 3 };
    let contacts: Contact[] = [
      { x: 4, y: 2, symbol: "+" },
      { x: 12, y: 3, symbol: "#" },
      { x: 19, y: 1, symbol: "#" },
      { x: 23, y: 5, symbol: "+" }
    ];
    let score = 0;
    let shield = 1;
    let time = 0;
    let queuedMovement: { x: number; y: number } | undefined;
    let drift = 0;
    let distance = 0;
    let finished = false;

    const resolveContacts = (shieldHeld: boolean) => {
      contacts = contacts.filter((contact) => {
        if (contact.x !== ship.x || contact.y !== ship.y) return true;
        if (contact.symbol === "+") {
          score += 25;
          shield = Math.min(shieldCapacity, shield + 1);
        } else if (shieldHeld && shield > 0) {
          shield--;
        } else {
          finished = true;
        }
        return false;
      });
    };

    const draw = (): ArcadeFrame => {
      const board = Array.from({ length: rows }, () => Array<string>(columns).fill(" "));
      for (const contact of contacts) board[contact.y][contact.x] = contact.symbol;
      board[ship.y][ship.x] = finished ? "X" : ">";
      const edge = `+${"-".repeat(columns)}+`;
      return {
        score,
        screen: [
          edge,
          ...board.map((row) => `|${row.join("")}|`),
          edge,
          finished
            ? "Hull breach"
            : `Shield ${shield}/${shieldCapacity}   + Survey  # Debris`
        ].join("\n"),
        ...(finished ? { finished: true } : {})
      };
    };

    let frame = draw();
    return {
      initial: frame,
      step(elapsedMs, held) {
        if (finished) return frame;
        const direction = {
          x: Number(held.has("right")) - Number(held.has("left")),
          y: Number(held.has("down")) - Number(held.has("up"))
        };
        if (direction.x || direction.y) queuedMovement = direction;
        time += elapsedMs;
        if (time < tickMs) return frame;

        const shieldHeld = held.has("action");
        while (time >= tickMs && !finished) {
          time -= tickMs;
          const movement = queuedMovement ?? direction;
          queuedMovement = undefined;
          ship = {
            x: clamp(ship.x + movement.x, columns),
            y: clamp(ship.y + movement.y, rows)
          };
          resolveContacts(shieldHeld);
          if (finished) break;

          drift++;
          if (drift < (distance < 30 ? 3 : 2)) continue;
          drift = 0;
          distance++;
          score++;
          for (const contact of contacts) contact.x--;
          contacts = contacts.filter(({ x }) => x >= 0);
          resolveContacts(shieldHeld);
          if (finished) break;

          const lane = Math.floor(distance / 3) % lanes.length;
          if (distance % 3 === 0) {
            contacts.push({ x: columns - 1, y: lanes[lane], symbol: "#" });
          }
          if (distance % 6 === 0) {
            contacts.push({
              x: columns - 1,
              y: lanes[(lane + 3) % lanes.length],
              symbol: "+"
            });
          }
          resolveContacts(shieldHeld);
        }

        frame = draw();
        return frame;
      }
    };
  }
};
