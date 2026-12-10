import { orbitGame } from "./orbit";
import { blocksGame } from "./blocks";
import { circuitGame } from "./circuit";
import type { ArcadeGame } from "./session";

export const cartridges = [
  {
    id: "orbit",
    title: "Orbit Patrol",
    description: "Navigate debris while surveying a distant orbit.",
    instructions:
      "Move in any direction. Collect + for 25 points and a shield charge. Hold Action to shield an impact. Avoid # debris.",
    art: [
      "   .      +        .  ",
      "       .::::.         ",
      "     .::####::.   *   ",
      "  --+::##@@##::+--    ",
      "     '::####::'       ",
      "  ^    '::::'      .  ",
      " /_\\         .       "
    ].join("\n")
  },
  {
    id: "blocks",
    title: "Block Foundry",
    description: "Sort falling cargo into bins to fill shipping orders.",
    instructions:
      "Left/right selects a bin. Down speeds descent; Action drops the cargo. Match the printed quantities. Three shipped orders win; three jams end the run.",
    art: [
      "    +-------------+   ",
      "    |  [][][]     |   ",
      "    |      []     |   ",
      "    | []          |   ",
      "    | [][]    [][]|   ",
      "    | [][][][]  []|   ",
      "    +-------------+   "
    ].join("\n")
  },
  {
    id: "circuit",
    title: "Circuit Runner",
    description: "Trace a route through a maze of signal gates.",
    instructions:
      "Move to a relay (R) and press Action to switch the open gate. Activate both relays and reach E. Shorter routes score more.",
    art: [
      "   +---------------+  ",
      "   | @--+     *    |  ",
      "   |    | +---+    |  ",
      "   |    +-|   |    |  ",
      "   |  *   +   +--[]|  ",
      "   |      |        |  ",
      "   +---------------+  "
    ].join("\n")
  }
] as const;

export type CartridgeId = (typeof cartridges)[number]["id"];

export const playableGames: Record<CartridgeId, ArcadeGame> = {
  orbit: orbitGame,
  blocks: blocksGame,
  circuit: circuitGame
};
