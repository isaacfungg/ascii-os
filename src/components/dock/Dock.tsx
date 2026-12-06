import { dockApplications } from "~/apps/registry";

export default function Dock({ hide }: { hide: boolean }) {
  const windows = useStore((state) => state.windows);
  const activeId = useStore((state) => state.activeWindowId);
  const open = new Set(Object.values(windows).map((record) => record.appId));
  const activeApp = activeId ? windows[activeId]?.appId : undefined;

  return (
    <nav className={`os-dock ${hide ? "os-chrome-hidden" : ""}`} aria-label="Dock">
      <ul>
        {dockApplications.map((app) => (
          <DockItem
            key={app.id}
            app={app}
            isOpen={open.has(app.id)}
            active={activeApp === app.id}
          />
        ))}
      </ul>
    </nav>
  );
}
