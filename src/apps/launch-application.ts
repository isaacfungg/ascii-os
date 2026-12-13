import { defaultDockSize } from "~/utils/constants";
import type { MouseEvent } from "react";
import { useStore } from "~/stores";
import { createApplicationLauncher, type ShellLaunchMode } from "./launcher";

const shellActions = {
  launchpad(mode: ShellLaunchMode) {
    const { launchpadOpen, setLaunchpadOpen } = useStore.getState();
    setLaunchpadOpen(mode === "open" || !launchpadOpen);
  }
};

export const launchApplication = createApplicationLauncher({
  openWindow(app) {
    const { openWindow, windowWorkspace, setLaunchpadOpen } = useStore.getState();
    const { width, height, offsetX = 0, offsetY = 0 } = app.defaults;
    setLaunchpadOpen(false);

    return openWindow({
      appId: app.id,
      aspectRatio: app.capabilities?.aspectRatio,
      bounds: {
        width,
        height,
        x: (windowWorkspace.width - width) / 2 + offsetX,
        y:
          (windowWorkspace.height - height - defaultDockSize + windowWorkspace.top) / 2 +
          offsetY
      }
    });
  },
  runShellAction(action, mode) {
    shellActions[action](mode);
  },
  openExternal(href) {
    window.open(href, "_blank", "noopener,noreferrer");
  }
});

export function launchApplicationLink(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return;
  }

  event.preventDefault();
  launchApplication(id);
}
