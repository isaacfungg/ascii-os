export function nextSearchIndex(
  index: number,
  key: "ArrowUp" | "ArrowDown",
  count: number
) {
  const next = index + (key === "ArrowUp" ? -1 : 1);
  return Math.max(0, Math.min(count - 1, next));
}
