import { useLayoutEffect, useRef } from "react";

export default function WindowHatch() {
  const strip = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const glyphs = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = strip.current;
    const cell = probe.current;
    const text = glyphs.current;
    if (!container || !cell || !text) return;
    let count = -1;

    const fit = () => {
      const width = cell.getBoundingClientRect().width;
      if (!width) return;
      const next = Math.floor(container.clientWidth / width);
      if (next === count) return;
      count = next;
      text.textContent = "/".repeat(count);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    observer.observe(cell);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="os-window-hatch" ref={strip} aria-hidden="true">
      <span className="os-window-hatch-cell" ref={probe}>
        /
      </span>
      <span className="os-window-hatch-glyphs" ref={glyphs} />
    </div>
  );
}
