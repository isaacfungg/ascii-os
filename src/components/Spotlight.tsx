import type { KeyboardEvent, RefObject } from "react";
import { format } from "date-fns";
import { launchApplication } from "~/apps/launch-application";
import { isPortfolioApplication, searchApplications } from "~/apps/registry";
import { nextSearchIndex } from "~/apps/search-navigation";

const getRandom = (min: number, max: number) => {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const getRandomDate = () => {
  const timeStamp = new Date().getTime();
  const randomStamp = getRandom(0, timeStamp);
  const date = format(randomStamp, "MM/dd/yyyy");
  return date;
};

interface SpotlightProps {
  toggleSpotlight: () => void;
  btnRef: RefObject<HTMLDivElement>;
}

export default function Spotlight({ toggleSpotlight, btnRef }: SpotlightProps) {
  const spotlightRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedRef = useRef<HTMLLIElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchText, setSearchText] = useState("");

  const showResults = searchText.trim() !== "";
  const results = showResults ? searchApplications(searchText) : [];
  const applicationResults = results.filter((app) => !isPortfolioApplication(app));
  const portfolioResults = results.filter(isPortfolioApplication);
  const groups = [
    { title: "Applications", results: applicationResults, startIndex: 0 },
    {
      title: "Portfolio",
      results: portfolioResults,
      startIndex: applicationResults.length
    }
  ];
  const curDetails = [...applicationResults, ...portfolioResults][selectedIndex];
  const selectedId = curDetails?.id;

  useClickOutside(spotlightRef, toggleSpotlight, [btnRef]);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const activate = (id: string) => {
    launchApplication(id);
    toggleSpotlight();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const { key } = event;

    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((index) => nextSearchIndex(index, key, results.length));
    } else if (key === "Enter" && curDetails) {
      event.preventDefault();
      activate(curDetails.id);
    } else if (key === "Escape") {
      toggleSpotlight();
    }
  };

  return (
    <div
      className="spotlight"
      onClick={() => inputRef.current?.focus()}
      ref={spotlightRef}
    >
      <div
        className="w-full h-12 sm:h-14 rounded-lg bg-transparent"
        grid="~ cols-8 sm:cols-11"
      >
        <div className="col-start-1 col-span-1 flex-center">
          <span className="i-bx:search ml-1 text-c-600 text-[28px]" />
        </div>
        <input
          ref={inputRef}
          className={`col-start-2 col-span-7 ${
            curDetails ? "sm:col-span-9" : "sm:col-span-10"
          } bg-transparent no-outline px-1`}
          text="c-black xl sm:2xl"
          placeholder="Spotlight Search"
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
          aria-activedescendant={
            curDetails ? `spotlight-option-${curDetails.id}` : undefined
          }
          autoFocus
        />
        {curDetails && (
          <div className="hidden sm:flex col-start-11 col-span-1 flex-center">
            <img
              w-8
              src={curDetails.icon}
              alt={curDetails.title}
              title={curDetails.title}
            />
          </div>
        )}
      </div>
      {showResults && (
        <div flex h-85 bg-transparent className="border-t border-menu">
          <div w="32 sm:72" className="border-r border-menu" p="x-2.5" overflow-y-scroll>
            <div id="spotlight-results" role="listbox" aria-label="Search results">
              {groups.map(({ title, results, startIndex }) =>
                results.length > 0 ? (
                  <div key={title} role="group" aria-label={title}>
                    <div
                      aria-hidden="true"
                      className={`spotlight-type ${
                        title === "Portfolio"
                          ? "mt-1.5 before:(content-empty absolute left-0 top-0 ml-2 w-63.5 border-t border-menu)"
                          : ""
                      }`}
                    >
                      {title}
                    </div>
                    <ul className="w-full text-xs" role="presentation">
                      {results.map((app, index) => {
                        const resultIndex = startIndex + index;
                        const selected = resultIndex === selectedIndex;

                        return (
                          <li
                            id={`spotlight-option-${app.id}`}
                            key={app.id}
                            ref={selected ? selectedRef : undefined}
                            role="option"
                            aria-selected={selected}
                            className={`pr-1 h-7 w-full flex rounded cursor-default ${
                              selected
                                ? "bg-blue-500 text-white"
                                : "bg-transparent text-c-black"
                            }`}
                            onClick={() => setSelectedIndex(resultIndex)}
                            onDoubleClick={() => activate(app.id)}
                          >
                            <div className="w-8 flex-center">
                              <img w-5 src={app.icon} alt="" />
                            </div>
                            <div className="flex-1 hstack overflow-hidden whitespace-nowrap">
                              {app.title}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null
              )}
            </div>
          </div>
          {curDetails && (
            <div className="flex-1 vstack">
              <div className="w-4/5 h-56 border-b border-menu" flex="center col">
                <img
                  w-32
                  src={curDetails.icon}
                  alt={curDetails.title}
                  title={curDetails.title}
                />
                <div m="t-4" text="xl c-black">
                  {curDetails.title}
                </div>
                <div text="xs c-500">
                  {`Version: ${getRandom(0, 99)}.${getRandom(0, 999)}`}
                </div>
              </div>
              <div className="flex-1 hstack text-xs">
                <div w="1/2" text="right c-500">
                  <div>Kind</div>
                  <div>Size</div>
                  <div>Created</div>
                  <div>Modified</div>
                  <div>Last opened</div>
                </div>
                <div className="flex-1 pl-2 text-c-black">
                  <div>
                    {isPortfolioApplication(curDetails) ? "Portfolio" : "Application"}
                  </div>
                  <div>{`${getRandom(0, 999)} G`}</div>
                  <div>{getRandomDate()}</div>
                  <div>{getRandomDate()}</div>
                  <div>{getRandomDate()}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
