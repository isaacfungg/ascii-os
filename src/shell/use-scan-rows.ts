import { useLayoutEffect, type RefObject } from "react";

export function useScanRows(scope: RefObject<HTMLElement>, enabled = true) {
  useLayoutEffect(() => {
    const container = scope.current;
    if (!enabled || !container) return;
    const targets = Array.from(container.querySelectorAll<HTMLElement>(".ascii-scan"));

    const updateRows = () => {
      if (!container.getClientRects().length) return;

      const positions = targets
        .map((target) => ({ target, top: target.getBoundingClientRect().top }))
        .sort((a, b) => a.top - b.top);
      let row = -1;
      let rowTop = -Infinity;

      for (const { target, top } of positions) {
        if (top - rowTop > 1) {
          row += 1;
          rowTop = top;
        }
        target.style.setProperty("--scan-index", String(row));
      }
      container.style.setProperty("--scan-count", String(Math.max(1, row + 1)));
    };

    updateRows();
    const observer = new ResizeObserver(updateRows);
    observer.observe(container);
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [scope, enabled]);
}
