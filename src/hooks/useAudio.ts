import { useEffect, useRef, useState } from "react";

export function useAudio(src: string, volume: number) {
  const current = useRef<HTMLAudioElement | null>(null);
  const graph = useRef<AudioContext | null>(null);
  const [element, setElement] = useState<HTMLAudioElement | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (current.current) current.current.volume = volume;
  }, [volume]);

  useEffect(
    () => () => {
      const audio = current.current;
      current.current = null;
      if (audio) {
        audio.onplay = null;
        audio.onpause = null;
        audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      if (graph.current) {
        void graph.current.close().catch(() => undefined);
        graph.current = null;
      }
    },
    []
  );

  const pause = () => current.current?.pause();

  const toggle = () => {
    if (!current.current) {
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = volume;
      audio.onplay = () => setPlaying(true);
      audio.onpause = () => setPlaying(false);
      audio.onerror = () => {
        setPlaying(false);
        setFailed(true);
      };
      current.current = audio;
      setElement(audio);
    }

    const audio = current.current;
    if (!audio.paused) {
      pause();
      return;
    }

    setFailed(false);
    if (audio.error) audio.load();
    if (!graph.current && typeof AudioContext !== "undefined") {
      try {
        const context = new AudioContext();
        graph.current = context;
        // Only route audio through Web Audio after the browser starts the context.
        void context
          .resume()
          .then(() => {
            if (current.current !== audio) return;
            const meter = context.createAnalyser();
            meter.fftSize = 2048;
            meter.minDecibels = -80;
            meter.maxDecibels = -25;
            const source = context.createMediaElementSource(audio);
            source.connect(meter);
            meter.connect(context.destination);
            setAnalyser(meter);
          })
          .catch(() => undefined);
      } catch {
        // Playback is still available on browsers without Web Audio.
      }
    } else if (graph.current?.state === "suspended") {
      void graph.current.resume().catch(() => undefined);
    }

    void audio.play().catch((error: unknown) => {
      if (
        current.current === audio &&
        !(error instanceof DOMException && error.name === "AbortError")
      ) {
        setPlaying(false);
        setFailed(true);
      }
    });
  };

  return { playing, pause, toggle, element, analyser, failed };
}
