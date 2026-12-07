export const wallpapers = ["orbit", "stars"] as const;

export interface VisualPreferences {
  scanlines: boolean;
  glitches: boolean;
  desktopEffects: boolean;
  wallpaper: (typeof wallpapers)[number];
}

const defaults: VisualPreferences = {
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

    return {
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
