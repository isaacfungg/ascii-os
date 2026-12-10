import type { KeyboardEvent } from "react";
import { nextLauncherIndex } from "~/apps/search-navigation";
import { BracketButton, TerminalHeading } from "~/shell/AsciiUI";
import { ApplicationIcon } from "./ApplicationIcon";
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
  const gridRef = useRef<HTMLUListElement>(null);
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

  const controls = () =>
    gridRef.current?.querySelectorAll<HTMLElement>("button, a[href]");

  const navigateGrid = (event: KeyboardEvent<HTMLUListElement>) => {
    const { key } = event;
    if (
      key !== "ArrowUp" &&
      key !== "ArrowDown" &&
      key !== "ArrowLeft" &&
      key !== "ArrowRight"
    )
      return;
    const items = Array.from(controls() ?? []);
    const index = items.findIndex((item) => item === event.target);
    if (index < 0) return;

    event.preventDefault();
    const columns = getComputedStyle(event.currentTarget).gridTemplateColumns.split(
      " "
    ).length;
    const next = nextLauncherIndex(index, key, items.length, columns);
    if (next === -1) inputRef.current?.focus();
    else items[next]?.focus();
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
        <header className="os-launcher-header">
          <div id="launchpad-title">
            <TerminalHeading>Launchpad</TerminalHeading>
          </div>
          <BracketButton
            className="os-search-close"
            onClick={close}
            aria-label="Close Launchpad"
          >
            X
          </BracketButton>
        </header>
        <label className="os-search-field">
          <span className="os-launcher-prompt" aria-hidden="true">
            $ launch
          </span>
          <input
            type="search"
            ref={inputRef}
            aria-label="Search Launchpad"
            placeholder="App name or keyword"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              const first = controls()?.[0];
              if (!first) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                first.focus();
              } else if (event.key === "Enter") {
                event.preventDefault();
                first.click();
              }
            }}
          />
        </label>
        {apps.length === 0 && (
          <p className="os-search-empty" role="status">
            No results
          </p>
        )}
        <ul className="os-launchpad-grid" ref={gridRef} onKeyDown={navigateGrid}>
          {apps.map((app) => {
            const content = (
              <>
                <ApplicationIcon name={app.icon} />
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
