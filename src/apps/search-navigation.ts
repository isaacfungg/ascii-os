export function nextSearchIndex(
  index: number,
  key: "ArrowUp" | "ArrowDown",
  count: number
) {
  const next = index + (key === "ArrowUp" ? -1 : 1);
  return Math.max(0, Math.min(count - 1, next));
}

export function nextLauncherIndex(
  index: number,
  key: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight",
  count: number,
  columns: number
) {
  if (key === "ArrowUp") return index < columns ? -1 : index - columns;
  if (key === "ArrowDown") {
    const nextRow = (Math.floor(index / columns) + 1) * columns;
    return nextRow < count ? Math.min(count - 1, index + columns) : index;
  }
  return nextSearchIndex(index, key === "ArrowLeft" ? "ArrowUp" : "ArrowDown", count);
}
