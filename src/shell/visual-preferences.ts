export const wallpapers = ["orbit", "stars"] as const;

export const uiScales = [55, 75, 100, 125] as const;

export interface VisualPreferences {
  uiScale: (typeof uiScales)[number];
  scanlines: boolean;
  glitches: boolean;
  desktopEffects: boolean;
  wallpaper: (typeof wallpapers)[number];
}

const defaults: VisualPreferences = {
  uiScale: 55,
  scanlines: true,
  glitches: true,
  desktopEffects: true,
  wallpaper: "orbit"
};

export function readVisualPreferences(value: string | null): VisualPreferences {
  if (value === null) return defaults;
  try {
    const saved: unknown = JSON.parse(value);
    if (typeof saved !== "object" || saved === null) return defaults;

    const uiScale = "uiScale" in saved ? saved.uiScale : undefined;
    return {
      uiScale: uiScales.find((scale) => scale === uiScale) ?? defaults.uiScale,
      scanlines:
        "scanlines" in saved && typeof saved.scanlines === "boolean"
          ? saved.scanlines
          : defaults.scanlines,
      glitches:
        "glitches" in saved && typeof saved.glitches === "boolean"
          ? saved.glitches
          : defaults.glitches,
      desktopEffects:
        "desktopEffects" in saved && typeof saved.desktopEffects === "boolean"
          ? saved.desktopEffects
          : defaults.desktopEffects,
      wallpaper: "wallpaper" in saved && saved.wallpaper === "stars" ? "stars" : "orbit"
    };
  } catch {
    return defaults;
  }
}
