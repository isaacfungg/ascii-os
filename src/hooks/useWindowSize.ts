const readSize = () => ({ winWidth: window.innerWidth, winHeight: window.innerHeight });

export function useWindowSize() {
  const [state, setState] = useState(readSize);

  useEffect(() => {
    let frame = 0;
    const resize = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = readSize();
        setState((previous) =>
          previous.winWidth === next.winWidth && previous.winHeight === next.winHeight
            ? previous
            : next
        );
      });
    };

    window.addEventListener("resize", resize, { passive: true });
    resize();
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return state;
}
