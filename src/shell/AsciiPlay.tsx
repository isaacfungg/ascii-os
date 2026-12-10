import { getDesktopScale } from "./desktop-scale";
import { useState, type ReactNode } from "react";

export function AsciiPlay({
  className,
  label,
  effect,
  signal,
  children
}: {
  className?: string;
  label: string;
  effect: string;
  signal: string;
  children: ReactNode;
}) {
  const [burst, setBurst] = useState(0);

  return (
    <div
      className={className ? `ascii-play ${className}` : "ascii-play"}
      data-play-effect={effect}
      onPointerMove={(event) => {
        if (
          event.pointerType === "touch" ||
          document.documentElement.dataset.motion !== "full"
        )
          return;
        const art = event.currentTarget.querySelector(".ascii-ripple");
        if (!art) return;
        const bounds = art.getBoundingClientRect();
        const scale = getDesktopScale(art);
        event.currentTarget.style.setProperty(
          "--ripple-x",
          `${(event.clientX - bounds.left) / scale}px`
        );
        event.currentTarget.style.setProperty(
          "--ripple-y",
          `${(event.clientY - bounds.top) / scale}px`
        );
      }}
    >
      {children}
      <button
        type="button"
        className="ascii-play-trigger"
        aria-label={label}
        onClick={() => setBurst((current) => current + 1)}
      />
      {burst > 0 && (
        <span
          key={burst}
          className="ascii-play-burst"
          aria-hidden="true"
          onAnimationEnd={() => setBurst(0)}
        >
          {signal}
        </span>
      )}
    </div>
  );
}
