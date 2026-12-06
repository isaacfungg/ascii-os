import type { ButtonHTMLAttributes, ReactNode } from "react";

export function AsciiIllustration({ art, label }: { art: string; label?: string }) {
  return (
    <pre
      className="ascii-illustration"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {art}
    </pre>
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

export function AsciiPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ascii-panel" aria-label={title}>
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

export function AsciiProgress({ label }: { label: string }) {
  return (
    <div className="ascii-progress" role="progressbar" aria-label={label}>
      <span aria-hidden="true" />
    </div>
  );
}
