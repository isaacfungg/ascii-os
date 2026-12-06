export function useAudio(src: string, volume: number) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  useEffect(
    () => () => {
      const element = audio.current;
      if (!element) return;
      audio.current = null;
      element.onplay = null;
      element.onpause = null;
      element.onerror = null;
      element.pause();
      element.removeAttribute("src");
      element.load();
    },
    []
  );

  const pause = () => audio.current?.pause();

  const toggle = () => {
    if (!audio.current) {
      const element = new Audio();
      element.loop = true;
      element.volume = volume;
      element.onplay = () => setPlaying(true);
      element.onpause = element.onerror = () => setPlaying(false);
      element.src = src;
      audio.current = element;
    }

    const element = audio.current;
    if (element.paused) void element.play().catch(() => setPlaying(false));
    else element.pause();
  };

  return { playing, pause, toggle };
}
