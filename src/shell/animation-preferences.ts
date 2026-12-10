import { create } from "zustand";
import {
  readAnimationPreference,
  resolveAnimationMode,
  type AnimationPreference
} from "./animation-mode";

import { readVisualPreferences, type VisualPreferences } from "./visual-preferences";

const deploymentPath = new URL(".", document.baseURI).pathname;
const storageKey = `ascii-os:animation:v1:${deploymentPath}`;
const visualKey = `ascii-os:visual:v1:${deploymentPath}`;

const readPreference = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const useVisualPreferences = create<
  VisualPreferences & { update: (change: Partial<VisualPreferences>) => void }
>((set, get) => ({
  ...readVisualPreferences(readPreference(visualKey)),
  update: (change) => {
    const { uiScale, scanlines, glitches, desktopEffects, wallpaper } = get();
    const next = { uiScale, scanlines, glitches, desktopEffects, wallpaper, ...change };
    set(next);
    try {
      localStorage.setItem(visualKey, JSON.stringify(next));
    } catch {
      // Keep the in-memory preferences when storage is unavailable.
    }
  }
}));

export const useAnimationPreferences = create<{
  preference: AnimationPreference;
  setPreference: (mode: AnimationPreference) => void;
}>((set) => ({
  preference: readAnimationPreference(readPreference(storageKey)),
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

  const syncEffects = ({ scanlines, glitches }: VisualPreferences) => {
    root.dataset.scanlines = scanlines ? "on" : "off";
    root.dataset.glitches = glitches ? "on" : "off";
  };

  syncMode();
  syncEffects(useVisualPreferences.getState());
  syncVisibility();
  const unsubscribe = useAnimationPreferences.subscribe(syncMode);
  const unsubscribeEffects = useVisualPreferences.subscribe(syncEffects);
  media.addEventListener("change", syncMode);
  document.addEventListener("visibilitychange", syncVisibility);
  return () => {
    unsubscribe();
    unsubscribeEffects();
    media.removeEventListener("change", syncMode);
    document.removeEventListener("visibilitychange", syncVisibility);
  };
}
