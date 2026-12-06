import { launchApplication, launchApplicationLink } from "~/apps/launch-application";
import type { Application } from "~/apps/registry";

interface DockItemProps {
  app: Application;
  isOpen: boolean;
  active: boolean;
}

export default function DockItem({ app, isOpen, active }: DockItemProps) {
  const { id, title, icon } = app;
  const glyph = <span className={`os-icon ${icon}`} aria-hidden="true" />;

  return (
    <li className={active ? "os-dock-active" : undefined} data-open={isOpen}>
      {app.kind === "external" ? (
        <a
          href={app.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => launchApplicationLink(event, id)}
          aria-label={title}
          title={title}
        >
          {glyph}
        </a>
      ) : (
        <button
          id={`dock-${id}`}
          type="button"
          onClick={() => launchApplication(id, "toggle")}
          aria-label={title}
          title={title}
          aria-current={active ? "true" : undefined}
        >
          {glyph}
        </button>
      )}
    </li>
  );
}
