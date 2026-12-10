import type { ArcadeFrame, ArcadeGame, ArcadeInput } from "./session.js";

const orders = [
  { targets: [3, 2, 1, 2, 3], cargo: [2, 3, 1, 3, 2] },
  { targets: [3, 2, 1, 3, 2], cargo: [1, 3, 2, 2, 3] },
  { targets: [3, 2, 2, 1, 3], cargo: [3, 2, 3, 2, 1] }
] as const;

const binCount = 5;
const chuteRows = 5;
const fallTime = 370;
const jamLimit = 3;
const startBin = 2;

export const blocksGame: ArcadeGame = {
  createRound() {
    let orderIndex = 0;
    let cargoIndex = 0;
    let filled = Array<number>(binCount).fill(0);
    let bin = startBin;
    let row = 0;
    let descent = 0;
    let lastDirection = 0;
    let horizontalWait = 0;
    let wasStamping = false;
    let jams = 0;
    let score = 0;
    let complete = false;
    let notice = "ROUTE CARGO TO MATCH TARGET";

    const render = (): ArcadeFrame => {
      const order = orders[orderIndex];
      const rows = Array.from({ length: chuteRows }, (_, index) => {
        const cells = Array.from({ length: binCount }, (_, column) =>
          index === row && column === bin && !complete
            ? `[${order.cargo[cargoIndex]}]`
            : " . "
        );
        return `|${cells.join("")}|`;
      });
      return {
        score,
        finished: complete ? true : undefined,
        screen: [
          `ORDER ${orderIndex + 1} of ${orders.length}   JAMS ${jams}/${jamLimit}`,
          "+---------------+",
          ...rows,
          "+---------------+",
          `TARGET ${order.targets.join(" ")}`,
          `FILLED ${filled.join(" ")}`,
          notice
        ].join("\n")
      };
    };

    const placeCargo = () => {
      const order = orders[orderIndex];
      const units = order.cargo[cargoIndex];
      if (filled[bin] + units > order.targets[bin]) {
        jams++;
        complete = jams >= jamLimit;
        notice = complete ? "FOUNDRY JAMMED" : "BIN FULL // LOAD RETURNED";
      } else {
        filled[bin] += units;
        score += units * 10;
        cargoIndex++;
        notice = `+${units * 10} // LOAD PLACED`;
        if (cargoIndex === order.cargo.length) {
          score += 100;
          complete = orderIndex + 1 === orders.length;
          notice = complete ? "ALL ORDERS SHIPPED" : "+100 // ORDER SHIPPED";
          if (!complete) {
            orderIndex++;
            cargoIndex = 0;
            filled = Array<number>(binCount).fill(0);
          }
        }
      }
      bin = startBin;
      row = 0;
      descent = 0;
    };

    return {
      initial: render(),
      step(elapsed, held: ReadonlySet<ArcadeInput>) {
        if (complete) return render();
        const direction = Number(held.has("right")) - Number(held.has("left"));
        horizontalWait -= elapsed;
        if (direction && (direction !== lastDirection || horizontalWait <= 0)) {
          bin = Math.max(0, Math.min(binCount - 1, bin + direction));
          horizontalWait = direction === lastDirection ? 115 : 210;
        }
        lastDirection = direction;

        const stamping = held.has("action");
        const drop = stamping && !wasStamping;
        wasStamping = stamping;
        descent += elapsed * (held.has("down") ? 4 : 1);
        if (descent >= fallTime) {
          descent -= fallTime;
          row++;
        }
        if (drop || row >= chuteRows) placeCargo();
        return render();
      }
    };
  }
};
