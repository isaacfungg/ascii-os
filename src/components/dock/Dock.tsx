import { memo } from "react";
import { useShallow } from "zustand/react/shallow";
import { dockApplications } from "~/apps/registry";

export default memo(function Dock({ hide }: { hide: boolean }) {
  const open = useStore(
    useShallow((state) => Object.values(state.windows).map(({ appId }) => appId))
  );
  const activeApp = useStore(({ activeWindowId, windows }) =>
    activeWindowId ? windows[activeWindowId]?.appId : undefined
  );

  return (
    <nav className={`os-dock ${hide ? "os-chrome-hidden" : ""}`} aria-label="Dock">
      <ul>
        {dockApplications.map((app) => (
          <DockItem
            key={app.id}
            app={app}
            isOpen={open.includes(app.id)}
            active={activeApp === app.id}
          />
        ))}
      </ul>
    </nav>
  );
});
