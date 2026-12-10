export const animationModes = ["off", "subtle", "full"] as const;
export type AnimationMode = (typeof animationModes)[number];

export function resolveAnimationMode(
  saved: string | null,
  reducedMotion: boolean
): AnimationMode {
  if (reducedMotion) return "off";
  return animationModes.find((mode) => mode === saved) ?? "full";
}
