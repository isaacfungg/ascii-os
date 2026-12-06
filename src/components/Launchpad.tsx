import { keepDialogFocus } from "~/utils/dialog-focus";
import { launchApplication, launchApplicationLink } from "~/apps/launch-application";
import {
  launchpadApplications,
  launchpadSearchApplications,
  searchApplications
} from "~/apps/registry";

export default function Launchpad() {
  const show = useStore((state) => state.launchpadOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [searchText, setSearchText] = useState("");
  const apps = searchText.trim()
    ? searchApplications(searchText, launchpadSearchApplications)
    : launchpadApplications;

  useEffect(() => {
    if (!show) return;
    const active = document.activeElement;
    returnFocus.current =
      active instanceof HTMLElement && active !== document.body
        ? active
        : document.getElementById("dock-launchpad");

    if (matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    else panelRef.current?.focus();
  }, [show]);

  const close = () => {
    useStore.getState().setLaunchpadOpen(false);
    returnFocus.current?.focus();
  };

  if (!show) return null;

  return (
    <div className="os-launchpad" onClick={close}>
      <section
        className="os-launchpad-panel"
        role="dialog"
        aria-modal="true"
        ref={panelRef}
        tabIndex={-1}
        aria-labelledby="launchpad-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            close();
          } else {
            keepDialogFocus(event);
          }
        }}
      >
        <header>
          <h2 id="launchpad-title">Launchpad</h2>
          <button
            className="os-topbar-button"
            type="button"
            aria-label="Close Launchpad"
            onClick={close}
          >
            <span className="os-icon i-lucide:x" aria-hidden="true" />
          </button>
        </header>
        <label className="os-search-field">
          <span className="os-icon i-lucide:search" aria-hidden="true" />
          <input
            type="search"
            ref={inputRef}
            aria-label="Search Launchpad"
            placeholder="Search apps and projects"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        {apps.length === 0 && (
          <p className="os-search-empty" role="status">
            No results
          </p>
        )}
        <ul className="os-launchpad-grid">
          {apps.map((app) => {
            const content = (
              <>
                <span className={`os-icon ${app.icon}`} aria-hidden="true" />
                <span>{app.title}</span>
              </>
            );

            return (
              <li key={app.id}>
                {app.kind === "external" ? (
                  <a
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      launchApplicationLink(event, app.id);
                      close();
                    }}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const result = launchApplication(app.id);
                      if (result.kind === "window")
                        requestAnimationFrame(() =>
                          document.getElementById(result.windowId)?.focus()
                        );
                    }}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
