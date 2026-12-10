import type { PetPosition } from "./position.js";

export type PetPanelSide = "left" | "right" | "above" | "below" | "overlay";

export function placePetPanel(
  position: PetPosition,
  workspace: { width: number; height: number },
  device: { width: number; height: number },
  preferred?: PetPanelSide
): { side: PetPanelSide; width: number; height: number; x: number; y: number } {
  const gap = 8;
  const width = Math.min(312, workspace.width);
  const desiredHeight = Math.min(370, workspace.height);
  const left = position.x * Math.max(0, workspace.width - device.width);
  const top = position.y * Math.max(0, workspace.height - device.height);
  const horizontal = (side: "left" | "right") => ({
    side,
    width,
    height: desiredHeight,
    x: side === "right" ? left + device.width + gap : left - width - gap,
    y: Math.min(top, workspace.height - desiredHeight)
  });

  const fitsRight = workspace.width - left - device.width >= width + gap;
  const fitsLeft = left >= width + gap;
  if (fitsLeft && (preferred === "left" || !fitsRight)) return horizontal("left");
  if (fitsRight) return horizontal("right");

  const above = Math.max(0, top - gap);
  const below = Math.max(0, workspace.height - top - device.height - gap);
  const side =
    preferred === "above" && above >= desiredHeight
      ? "above"
      : preferred === "below" && below >= desiredHeight
        ? "below"
        : above >= below
          ? "above"
          : "below";
  const available = side === "above" ? above : below;
  const x = Math.max(0, Math.min(left, workspace.width - width));
  if (available < 112) {
    return { side: "overlay", width, height: desiredHeight, x, y: 0 };
  }
  const height = Math.min(desiredHeight, available);
  return {
    side,
    width,
    height,
    x,
    y: side === "above" ? top - gap - height : top + device.height + gap
  };
}
