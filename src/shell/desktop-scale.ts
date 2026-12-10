// Pointer events and DOM rectangles use viewport pixels. Desktop layout uses
// unscaled CSS pixels, so convert before positioning anything from a DOM rect.
export function viewportToDesktop(
  point: { x: number; y: number },
  origin: { left: number; top: number },
  scale: number
) {
  return { x: (point.x - origin.left) / scale, y: (point.y - origin.top) / scale };
}

export function getDesktopScale(element: Element) {
  const desktop = element.closest<HTMLElement>(".os-desktop");
  return Number(desktop?.style.getPropertyValue("zoom")) || 1;
}
