import { focusWindowAfterRender } from "~/shell/window-focus";
import { ApplicationIcon } from "./ApplicationIcon";
import { BracketButton, TerminalHeading } from "~/shell/AsciiUI";
import type { KeyboardEvent, RefObject } from "react";
import { launchApplication } from "~/apps/launch-application";
import { isPortfolioApplication, searchApplications } from "~/apps/registry";
import { nextSearchIndex } from "~/apps/search-navigation";

interface SpotlightProps {
  onClose: () => void;
  btnRef: RefObject<HTMLButtonElement>;
}

export default function Spotlight({ onClose, btnRef }: SpotlightProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLLIElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchText, setSearchText] = useState("");

  const showResults = searchText.trim() !== "";
  const results = showResults ? searchApplications(searchText) : [];
  const apps = results.filter((app) => !isPortfolioApplication(app));
  const portfolio = results.filter(isPortfolioApplication);
  const groups = [
    { title: "Applications", entries: apps, offset: 0 },
    { title: "Portfolio", entries: portfolio, offset: apps.length }
  ];
  const selected = [...apps, ...portfolio][selectedIndex];

  const excluded = useMemo(() => [btnRef], [btnRef]);
  useClickOutside(panelRef, onClose, excluded);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selected?.id]);

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (!viewport || !panel) return;
    const sync = () => {
      const scale = Number(panel.closest<HTMLElement>(".os-desktop")?.style.zoom) || 1;
      const height =
        (viewport.offsetTop + viewport.height - panel.getBoundingClientRect().top) /
        scale;
      panel.style.setProperty("--search-visible-height", `${Math.max(0, height - 8)}px`);
    };
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
    };
  }, []);

  const dismiss = () => {
    onClose();
    btnRef.current?.focus();
  };

  const activate = (id: string) => {
    const result = launchApplication(id);
    if (result.kind === "window") {
      onClose();
      focusWindowAfterRender(result.windowId);
    } else if (result.kind === "external") {
      dismiss();
    } else {
      onClose();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const { key } = event;

    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((index) => nextSearchIndex(index, key, results.length));
    } else if (key === "Enter" && selected) {
      event.preventDefault();
      activate(selected.id);
    }
  };

  return (
    <div
      className="os-search"
      ref={panelRef}
      role="dialog"
      aria-label="App search"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) dismiss();
      }}
    >
      <header className="os-launcher-header">
        <TerminalHeading>Spotlight</TerminalHeading>
        <BracketButton
          className="os-search-close"
          onClick={dismiss}
          aria-label="Close search"
        >
          X
        </BracketButton>
      </header>
      <div className="os-search-field">
        <span className="os-launcher-prompt" aria-hidden="true">
          $ find
        </span>
        <input
          type="search"
          placeholder="App name or keyword"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-label="Spotlight Search"
          aria-expanded={showResults}
          aria-controls={showResults ? "spotlight-results" : undefined}
          aria-activedescendant={selected ? `spotlight-option-${selected.id}` : undefined}
          autoFocus
        />
      </div>
      {showResults && (
        <>
          {results.length === 0 && (
            <p className="os-search-empty" role="status">
              No results
            </p>
          )}
          <div
            className="os-search-results"
            id="spotlight-results"
            role="listbox"
            aria-label="Search results"
          >
            {groups.map(
              ({ title, entries, offset }) =>
                entries.length > 0 && (
                  <div key={title} role="group" aria-label={title}>
                    <div aria-hidden="true" className="os-search-group">
                      {title}
                    </div>
                    <ul role="presentation">
                      {entries.map((app, index) => {
                        const active = index + offset === selectedIndex;
                        return (
                          <li
                            id={`spotlight-option-${app.id}`}
                            key={app.id}
                            ref={active ? selectedRef : undefined}
                            role="option"
                            aria-selected={active}
                            onClick={() => activate(app.id)}
                          >
                            <ApplicationIcon name={app.icon} />
                            <span>{app.title}</span>
                            {active && (
                              <span className="os-search-enter" aria-hidden="true">
                                [Enter]
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )
            )}
          </div>
        </>
      )}
    </div>
  );
}
