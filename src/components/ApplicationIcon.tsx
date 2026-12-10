import { pixelIconPaths, type PixelIconName } from "~/apps/pixel-icons";

export function ApplicationIcon({ name }: { name: PixelIconName }) {
  return (
    <svg
      className="os-app-icon"
      viewBox="0 0 12 12"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={pixelIconPaths[name]} />
    </svg>
  );
}
