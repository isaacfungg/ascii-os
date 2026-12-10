import { getDesktopScale } from "./desktop-scale";
import {
  useEffect,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode
} from "react";

export function AsciiIllustration({
  art,
  label,
  animated = false,
  shaded = false
}: {
  art: string;
  label?: string;
  animated?: boolean;
  shaded?: boolean;
}) {
  const characters = useMemo(() => {
    if (!animated && !shaded) return art;
    // Animate only a few glyphs and keep all whitespace in the same preformatted flow.
    let offset = 0;
    const glyphs: ReactNode[] = [];
    for (let index = 0; index < art.length; index++) {
      const glyph = art[index];
      const flicker = animated && !/\s/.test(glyph) && (index * 17) % 47 <= 1;
      const tone =
        shaded &&
        (/[#%@=]/.test(glyph)
          ? "ascii-art-highlight"
          : /[.,:~]/.test(glyph)
            ? "ascii-art-shade"
            : "");
      if (!flicker && !tone) continue;

      glyphs.push(art.slice(offset, index));
      glyphs.push(
        <span
          key={index}
          className={[flicker && "ascii-flicker", tone].filter(Boolean).join(" ")}
          style={flicker ? { animationDelay: `${-(index % 19) * 310}ms` } : undefined}
        >
          {glyph}
        </span>
      );
      offset = index + 1;
    }
    glyphs.push(art.slice(offset));
    return glyphs;
  }, [art, animated, shaded]);
  const artWidth = Math.max(1, ...art.split("\n").map((line) => line.length)) * 0.61;

  return (
    <pre
      className={animated ? "ascii-illustration ascii-ripple" : "ascii-illustration"}
      style={shaded ? ({ "--ascii-art-width": artWidth } as CSSProperties) : undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerMove={
        animated
          ? (event) => {
              if (
                document.documentElement.dataset.motion !== "full" ||
                event.pointerType === "touch"
              )
                return;
              const element = event.currentTarget;
              const box = element.getBoundingClientRect();
              const scale = getDesktopScale(element);
              element.style.setProperty(
                "--ripple-x",
                `${(event.clientX - box.left) / scale}px`
              );
              element.style.setProperty(
                "--ripple-y",
                `${(event.clientY - box.top) / scale}px`
              );
            }
          : undefined
      }
    >
      {characters}
      {animated && (
        <span aria-hidden="true" className="ascii-ripple-layer">
          {art}
        </span>
      )}
    </pre>
  );
}

export function AsciiBullet({ label }: { label: string }) {
  const animation = useRef<Animation | null>(null);
  useEffect(() => () => animation.current?.cancel(), []);

  return (
    <button
      className="ascii-bullet"
      type="button"
      aria-label={`Highlight ${label}`}
      onClick={(event) => {
        const mode = document.documentElement.dataset.motion;
        if (mode === "off" || document.hidden) return;
        animation.current?.cancel();
        const row = event.currentTarget.closest("dt");
        animation.current = (row ?? event.currentTarget).animate(
          [
            { textShadow: "none" },
            { textShadow: ".35ch 0 5px #fff8" },
            { textShadow: "none" }
          ],
          { duration: 360, easing: "ease-out" }
        );
      }}
    >
      <span aria-hidden="true">&gt;</span>
    </button>
  );
}

export function TerminalHeading({
  children,
  level = 2
}: {
  children: ReactNode;
  level?: 1 | 2 | 3;
}) {
  const Heading = level === 1 ? "h1" : level === 2 ? "h2" : "h3";
  return (
    <Heading className="ascii-heading" data-level={level}>
      <span aria-hidden="true">{"//"}</span> {children}
    </Heading>
  );
}

export function AsciiDivider() {
  return <div className="ascii-divider" aria-hidden="true" />;
}

export function AsciiPanel({
  title,
  children,
  className
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={className ? `ascii-panel ${className}` : "ascii-panel"}
      aria-label={title}
    >
      <TerminalHeading>{title}</TerminalHeading>
      <AsciiDivider />
      {children}
    </section>
  );
}

export function BracketText({ children }: { children: ReactNode }) {
  return (
    <span className="ascii-brackets">
      <span aria-hidden="true">[</span>
      {children}
      <span aria-hidden="true">]</span>
    </span>
  );
}

export function BracketButton({
  children,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} type={type} className={`ascii-button ${className}`}>
      <BracketText>{children}</BracketText>
    </button>
  );
}

export function AsciiStatus({ children }: { children: ReactNode }) {
  return (
    <span className="ascii-status">
      <BracketText>{children}</BracketText>
    </span>
  );
}

export function AsciiIndicator({
  glyph = "▪",
  variant = "blink",
  delay = 0
}: {
  glyph?: string;
  variant?: "blink" | "pulse";
  delay?: number;
}) {
  return (
    <span
      className={`ascii-indicator ascii-indicator-${variant}`}
      aria-hidden="true"
      style={{ animationDelay: `${delay}ms` }}
    >
      {glyph}
    </span>
  );
}

export function CharacterEffect({
  text,
  effect
}: {
  text: string;
  effect: "typing" | "cursor" | "reveal";
}) {
  if (effect === "cursor")
    return (
      <span className="ascii-effect ascii-cursor" aria-hidden="true">
        {text}
      </span>
    );

  return (
    <span className={`ascii-effect ascii-${effect}`}>
      {Array.from(text, (character, index) => (
        <span key={index} style={{ animationDelay: `${Math.min(index, 24) * 22}ms` }}>
          {character}
        </span>
      ))}
    </span>
  );
}

export function AsciiLoading({ children }: { children: ReactNode }) {
  return (
    <div className="ascii-loading" role="status">
      <span className="ascii-spinner" aria-hidden="true">
        {["|", "/", "-", "\\"].map((frame) => (
          <i key={frame}>{frame}</i>
        ))}
      </span>
      {children}
    </div>
  );
}

export function AsciiProgress({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="ascii-progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
    >
      <span aria-hidden="true" style={{ width: `${value}%` }} />
    </div>
  );
}
