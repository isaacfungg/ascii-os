const previousFocus = new WeakMap<HTMLElement, HTMLElement>();

export function rememberWindowFocus(window: HTMLElement, target: EventTarget) {
  if (target instanceof HTMLElement && target !== window)
    previousFocus.set(window, target);
}

export function focusWindowAfterRender(id: string | null, fallback?: string) {
  requestAnimationFrame(() => {
    const window = id ? document.getElementById(id) : null;
    if (window && !window.classList.contains("os-window-minimized")) {
      if (window.contains(document.activeElement)) return;
      const previous = previousFocus.get(window);
      if (previous && window.contains(previous)) previous.focus({ preventScroll: true });
      if (!window.contains(document.activeElement)) window.focus({ preventScroll: true });
    } else {
      const target =
        (fallback && document.getElementById(fallback)) ||
        document.querySelector<HTMLElement>('[aria-label="Search apps"]');
      target?.focus({ preventScroll: true });
    }
  });
}
