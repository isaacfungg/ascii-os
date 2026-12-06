import type { KeyboardEvent } from "react";

export function keepDialogFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;

  const controls = event.currentTarget.querySelectorAll<HTMLElement>(
    "input:not(:disabled), button:not(:disabled), a[href]"
  );
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (!first || !last) return;

  const entering = event.target === event.currentTarget;
  if (
    event.shiftKey
      ? entering || event.target === first
      : entering || event.target === last
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
