export const animationModes = ["off", "subtle", "full"] as const;
export type AnimationMode = (typeof animationModes)[number];
export const animationPreferences = ["system", ...animationModes] as const;
export type AnimationPreference = (typeof animationPreferences)[number];

export function readAnimationPreference(saved: string | null): AnimationPreference {
  return animationPreferences.find((mode) => mode === saved) ?? "system";
}

export function resolveAnimationMode(
  saved: string | null,
  reducedMotion: boolean
): AnimationMode {
  if (reducedMotion) return "off";
  const preference = readAnimationPreference(saved);
  return preference === "system" ? "full" : preference;
}

// A visitor can explicitly opt into the interactive desktop sequences while
// leaving the OS preference in effect for ambient and decorative animation.
export function resolveInteractionMotion(
  preference: AnimationPreference,
  reducedMotion: boolean
): AnimationMode {
  return preference === "system" ? resolveAnimationMode(null, reducedMotion) : preference;
}
