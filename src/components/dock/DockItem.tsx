import { focusWindowAfterRender } from "~/shell/window-focus";
import { ApplicationIcon } from "~/components/ApplicationIcon";
import type { CSSProperties } from "react";
import { launchApplication, launchApplicationLink } from "~/apps/launch-application";
import type { Application } from "~/apps/registry";

interface DockItemProps {
  app: Application;
  windowMode?: "normal" | "maximized" | "minimized";
  active: boolean;
  indicatorDelay: number;
}

export default function DockItem({
  app,
  windowMode,
  active,
  indicatorDelay
}: DockItemProps) {
  const { id, title, icon } = app;
  const glyph = <ApplicationIcon name={icon} />;

  return (
    <li
      className={active ? "os-dock-active" : undefined}
      data-open={Boolean(windowMode)}
      data-window-mode={windowMode}
      data-dock-label={title}
      style={{ "--dock-indicator-delay": `${indicatorDelay}ms` } as CSSProperties}
    >
      {app.kind === "external" ? (
        <a
          href={app.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => launchApplicationLink(event, id)}
          aria-label={title}
        >
          {glyph}
        </a>
      ) : (
        <button
          id={`dock-${id}`}
          type="button"
          onClick={(event) => {
            const result = launchApplication(id, "toggle");
            if (event.detail === 0 && result.kind === "window") {
              const { activeWindowId } = useStore.getState();
              focusWindowAfterRender(activeWindowId, `dock-${id}`);
            }
            if (
              result.kind !== "window" ||
              document.documentElement.dataset.motion !== "full" ||
              useStore.getState().windows[result.windowId]?.mode === "minimized"
            )
              return;
            const icon = event.currentTarget.firstElementChild;
            icon?.getAnimations().forEach((animation) => animation.cancel());
            icon?.animate(
              [{ translate: "0 0" }, { translate: "0 -4px" }, { translate: "0 0" }],
              { duration: 260, easing: "ease-out" }
            );
          }}
          aria-label={title}
          aria-current={active ? "true" : undefined}
        >
          {glyph}
        </button>
      )}
    </li>
  );
}
