import { useEffect, type RefObject } from "react";

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);
let busyUntil = 0;

export function useCrtGlitches(scope: RefObject<HTMLElement>, view?: number | null) {
  useEffect(() => {
    const targets = scope.current?.querySelectorAll<HTMLElement>("[data-crt-artwork]");
    if (!targets?.length) return;

    const cleanups = Array.from(targets, (target) => {
      let timer: number;
      const schedule = (delay = randomBetween(5000, 15000)) => {
        timer = window.setTimeout(glitch, delay);
      };
      const glitch = () => {
        if (
          document.documentElement.dataset.motion !== "full" ||
          document.documentElement.dataset.glitches === "off" ||
          document.hidden ||
          target.closest(".os-window-minimized") ||
          !target.getClientRects().length
        ) {
          schedule();
          return;
        }

        const now = performance.now();
        if (now < busyUntil) {
          schedule(busyUntil - now + randomBetween(250, 600));
          return;
        }

        const duration = randomBetween(100, 300);
        busyUntil = now + duration + 300;
        document
          .getElementById("crt-slice-field")
          ?.setAttribute("seed", String(Math.floor(randomBetween(1, 999))));
        target.dataset.crtGlitch = "";
        timer = window.setTimeout(() => {
          delete target.dataset.crtGlitch;
          schedule();
        }, duration);
      };

      schedule();
      return () => {
        window.clearTimeout(timer);
        delete target.dataset.crtGlitch;
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [scope, view]);
}
