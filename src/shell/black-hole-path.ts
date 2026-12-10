export interface Point {
  x: number;
  y: number;
}

export function viewportToLocal(delta: Point, horizontal: Point, vertical: Point): Point {
  const determinant = horizontal.x * vertical.y - horizontal.y * vertical.x;
  if (Math.abs(determinant) < 0.00001) return delta;
  return {
    x: (delta.x * vertical.y - delta.y * vertical.x) / determinant,
    y: (horizontal.x * delta.y - horizontal.y * delta.x) / determinant
  };
}

export function spiralPoint(
  start: Point,
  center: Point,
  progress: number,
  direction: number
) {
  if (progress <= 0) return start;
  if (progress >= 1) return center;
  const x = start.x - center.x;
  const y = start.y - center.y;
  const angle = direction * 1.9 * progress ** 2;
  const radius = 1 - progress ** 3;
  return {
    x: center.x + radius * (x * Math.cos(angle) - y * Math.sin(angle)),
    y: center.y + radius * (x * Math.sin(angle) + y * Math.cos(angle))
  };
}
