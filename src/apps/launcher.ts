import {
  getApplication,
  type ShellApplication,
  type WindowApplication
} from "./registry.js";

export type ShellLaunchMode = "open" | "toggle";

type LaunchResult =
  | { kind: "window"; windowId: string }
  | { kind: "shell" | "external" }
  | { kind: "unknown" };

interface LaunchHandlers {
  openWindow: (app: WindowApplication) => string;
  runShellAction: (action: ShellApplication["action"], mode: ShellLaunchMode) => void;
  openExternal: (href: string) => void;
}

export function createApplicationLauncher(
  handlers: LaunchHandlers,
  lookup = getApplication
) {
  return (id: string, shellMode: ShellLaunchMode = "open"): LaunchResult => {
    const app = lookup(id);
    if (!app) return { kind: "unknown" };

    switch (app.kind) {
      case "window":
        return { kind: "window", windowId: handlers.openWindow(app) };
      case "shell":
        handlers.runShellAction(app.action, shellMode);
        return { kind: "shell" };
      case "external":
        handlers.openExternal(app.href);
        return { kind: "external" };
    }
  };
}
