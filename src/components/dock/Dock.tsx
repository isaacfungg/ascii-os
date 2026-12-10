import { memo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { dockApplications } from "~/apps/registry";
import { NekoPixel } from "~/pet/NekoPixel";
import { getDesktopScale, viewportToDesktop } from "~/shell/desktop-scale";
import { useNekoVisibility } from "~/pet/visibility";

export default memo(function Dock({ hide }: { hide: boolean }) {
  const open = useStore(
    useShallow((state) =>
      Object.fromEntries(
        Object.values(state.windows).map(({ appId, mode }) => [appId, mode])
      )
    )
  );
  const activeApp = useStore(({ activeWindowId, windows }) =>
    activeWindowId ? windows[activeWindowId]?.appId : undefined
  );

  const nekoVisible = useNekoVisibility((state) => state.visible);
  const toggleNeko = useNekoVisibility((state) => state.toggle);

  const [tooltip, setTooltip] = useState<{ title: string; center: number }>();
  const dismiss = () => setTooltip(undefined);

  const showTooltip = (target: EventTarget | null) => {
    const item =
      target instanceof Element ? target.closest<HTMLElement>("[data-dock-label]") : null;
    if (!item?.dataset.dockLabel) return;
    const bounds = item.getBoundingClientRect();
    const desktop = item.closest(".os-desktop");
    if (!desktop) return;
    const center = viewportToDesktop(
      { x: bounds.left + bounds.width / 2, y: bounds.top },
      desktop.getBoundingClientRect(),
      getDesktopScale(item)
    ).x;
    setTooltip({ title: item.dataset.dockLabel, center });
  };

  return (
    <>
      <nav
        className={`os-dock ${hide ? "os-chrome-hidden" : ""}`}
        aria-label="Dock"
        onPointerOver={(event) => {
          if (event.pointerType === "mouse") showTooltip(event.target);
        }}
        onPointerLeave={dismiss}
        onFocus={(event) => showTooltip(event.target)}
        onBlur={dismiss}
        onScroll={dismiss}
        onClick={dismiss}
        onKeyDown={(event) => {
          if (event.key === "Escape") dismiss();
        }}
      >
        <ul>
          {dockApplications.map((app, index) => (
            <DockItem
              key={app.id}
              app={app}
              indicatorDelay={index * 460}
              windowMode={open[app.id]}
              active={activeApp === app.id}
            />
          ))}
          <li
            className={nekoVisible ? "os-dock-active" : undefined}
            data-open={nekoVisible}
            data-dock-label="Neko"
          >
            <button
              id="dock-neko"
              type="button"
              aria-label="Neko"
              aria-controls="neko-device"
              aria-pressed={nekoVisible}
              onClick={toggleNeko}
            >
              <NekoPixel glyph="cat" className="os-app-icon" />
            </button>
          </li>
        </ul>
      </nav>
      {!hide && tooltip && (
        <span
          className="os-dock-tooltip"
          style={{ left: `clamp(90px, ${tooltip.center}px, calc(100% - 90px))` }}
          aria-hidden="true"
        >
          {tooltip.title}
        </span>
      )}
    </>
  );
});
