import { launchApplication, launchApplicationLink } from "~/apps/launch-application";
import {
  launchpadApplications,
  launchpadSearchApplications,
  searchApplications
} from "~/apps/registry";
import { wallpapers } from "~/configs";

export default function Launchpad() {
  const dark = useStore((state) => state.dark);
  const show = useStore((state) => state.launchpadOpen);
  const closeLaunchpad = () => useStore.getState().setLaunchpadOpen(false);
  const [searchText, setSearchText] = useState("");
  const [focus, setFocus] = useState(false);
  const apps = searchText.trim()
    ? searchApplications(searchText, launchpadSearchApplications)
    : launchpadApplications;

  const animation = show ? "scale-100 ease-in" : "scale-110 opacity-0 invisible ease-out";

  return (
    <div
      className={`${animation} z-30 transform transition duration-200 size-full fixed overflow-hidden bg-center bg-cover`}
      id="launchpad"
      style={{
        backgroundImage: `url(${dark ? wallpapers.night : wallpapers.day})`
      }}
      onClick={closeLaunchpad}
    >
      <div className="size-full absolute bg-gray-900/20 backdrop-blur-2xl">
        <div
          className="mx-auto flex h-7 w-64 mt-5 bg-gray-200/10 border border-gray-200/30 rounded-md"
          onClick={(e) => e.stopPropagation()}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
        >
          <div
            className={`${
              focus ? "w-6 duration-200" : "w-26 delay-250"
            } hstack justify-end`}
          >
            <span className="i-bx:search ml-1 text-white" />
          </div>
          <input
            className="flex-1 min-w-0 no-outline bg-transparent px-1 text-sm text-white"
            placeholder="Search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <div
          className="max-w-[1100px] mx-auto mt-8 w-full px-4 sm:px-10"
          grid="~ flow-row cols-4 sm:cols-7"
        >
          {apps.map((app) => {
            const image = <img src={app.icon} alt={app.title} title={app.title} />;
            const className = "w-14 sm:w-20 mx-auto";

            return (
              <div key={app.id} h="32 sm:36" flex="~ col">
                {app.kind === "external" ? (
                  <a
                    className={className}
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      event.stopPropagation();
                      launchApplicationLink(event, app.id);
                    }}
                  >
                    {image}
                  </a>
                ) : (
                  <button
                    className={className}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      launchApplication(app.id);
                    }}
                  >
                    {image}
                  </button>
                )}
                <span m="t-2 x-auto" text="white xs sm:sm">
                  {app.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
