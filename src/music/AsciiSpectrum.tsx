import { useEffect, useRef } from "react";
import { resolveAnimationMode } from "~/shell/animation-mode";
import { useAnimationPreferences } from "~/shell/animation-preferences";
import { createFrequencyBands, quietSpectrum, renderSpectrum } from "./spectrum";

export function Spectrum({
  analyser,
  active
}: {
  analyser: AnalyserNode | null;
  active: boolean;
}) {
  const display = useRef<HTMLPreElement>(null);
  const preference = useAnimationPreferences((state) => state.preference);

  useEffect(() => {
    if (!analyser || !active || !display.current) return;
    const target = display.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const bands = createFrequencyBands(analyser.context.sampleRate, analyser.fftSize);
    let timer: number | undefined;

    const draw = () => {
      analyser.getByteFrequencyData(bins);
      target.textContent = renderSpectrum(bins, bands);
    };

    const sync = () => {
      window.clearInterval(timer);
      const mode = resolveAnimationMode(preference, reduced.matches);
      if (document.hidden || mode === "off") {
        target.textContent = quietSpectrum;
        return;
      }
      draw();
      timer = window.setInterval(draw, mode === "subtle" ? 180 : 85);
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      target.textContent = quietSpectrum;
    };
  }, [analyser, active, preference]);

  return (
    <div className="music-spectrum" aria-hidden="true">
      <pre ref={display}>{quietSpectrum}</pre>
      <span className="music-spectrum-scale">
        <span>LOW</span>
        <span>HIGH</span>
      </span>
    </div>
  );
}
