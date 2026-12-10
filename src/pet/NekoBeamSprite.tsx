import type { CSSProperties, ReactNode } from "react";
import type { NekoAbduction } from "~/shell/UfoEncounter";

export function NekoBeamSprite({
  abduction,
  scale,
  children
}: {
  abduction: NekoAbduction;
  scale: number;
  children: ReactNode;
}) {
  const half = 32;
  const { source, destination, x, y, phase, duration } = abduction;
  const style = {
    "--neko-beam-from-x": `${source.x / scale - half}px`,
    "--neko-beam-from-y": `${source.y / scale - half}px`,
    "--neko-beam-to-x": `${x / scale - half}px`,
    "--neko-beam-to-y": `${y / scale - half}px`,
    "--neko-beam-landing-x": `${destination.x / scale - half}px`,
    "--neko-beam-landing-y": `${destination.y / scale - half}px`,
    "--neko-beam-duration": `${duration}ms`
  } as CSSProperties;

  return (
    <div
      className="neko-desktop-sprite neko-beam-sprite"
      data-phase={phase}
      style={style}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}
