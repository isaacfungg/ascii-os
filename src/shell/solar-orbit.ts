export const ringTilt = 0.32;
export const ringRadius = { major: 1.74, minor: 0.47 };

export function projectOrbit(phase: number, major: number, minor: number, tilt: number) {
  const along = Math.cos(phase) * major;
  const depth = Math.sin(phase);
  const across = depth * minor;
  const x = along * Math.cos(tilt) + across * Math.sin(tilt);
  const y = across * Math.cos(tilt) - along * Math.sin(tilt);

  return {
    x,
    y,
    occluded: depth < 0 && x * x + y * y < 1.04
  };
}
