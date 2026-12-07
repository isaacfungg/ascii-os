import { create } from "zustand";
import { resolveAnimationMode, type AnimationMode } from "./animation-mode";

const storageKey = `ascii-os:animation:v1:${new URL(".", document.baseURI).pathname}`;

const readPreference = () => {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
};

export const useAnimationPreferences = create<{
  preference: AnimationMode;
  setPreference: (mode: AnimationMode) => void;
}>((set) => ({
  preference: resolveAnimationMode(readPreference(), false),
  setPreference: (preference) => {
    set({ preference });
    try {
      localStorage.setItem(storageKey, preference);
    } catch {
      // Keep the in-memory preference when storage is unavailable.
    }
  }
}));

export function syncAnimationPreferences() {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const syncMode = () => {
    root.dataset.motion = resolveAnimationMode(
      useAnimationPreferences.getState().preference,
      media.matches
    );
  };
  const syncVisibility = () => {
    root.dataset.pageHidden = String(document.hidden);
  };

  syncMode();
  syncVisibility();
  const unsubscribe = useAnimationPreferences.subscribe(syncMode);
  media.addEventListener("change", syncMode);
  document.addEventListener("visibilitychange", syncVisibility);
  return () => {
    unsubscribe();
    media.removeEventListener("change", syncMode);
    document.removeEventListener("visibilitychange", syncVisibility);
  };
}
