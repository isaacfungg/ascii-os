import { memo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { dockApplications } from "~/apps/registry";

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

  const [tooltip, setTooltip] = useState<{ title: string; center: number }>();
  const dismiss = () => setTooltip(undefined);

  const showTooltip = (target: EventTarget | null) => {
    const item =
      target instanceof Element ? target.closest<HTMLElement>("[data-dock-label]") : null;
    if (!item?.dataset.dockLabel) return;
    const bounds = item.getBoundingClientRect();
    setTooltip({ title: item.dataset.dockLabel, center: bounds.left + bounds.width / 2 });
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
