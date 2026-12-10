import { useState, type FormEvent } from "react";
import { ApplicationIcon } from "~/components/ApplicationIcon";
import { portfolio, projectRepository } from "~/portfolio/content";
import { BracketButton, TerminalHeading } from "~/shell/AsciiUI";
import "./safari.css";

const favorites = [
  { id: "github", title: "GitHub", href: portfolio.contact.github },
  { id: "linkedin", title: "LinkedIn", href: portfolio.contact.linkedin },
  { id: "source", title: "ASCII OS Source", href: projectRepository }
] as const;

const favoriteIcons = {
  github:
    "M2 1h2v1h1v1h6V2h1V1h2v4h1v2h1v4h-1v2h-2v1h-2v2H8v-2H5v-1H3v-2H1V7h1zM4 7v3h2V7zm6 0v3h2V7zM6 11v1h4v-1z",
  linkedin: "M1 1h14v14H1zm2 3v2h2V4zm0 3v5h2V7zm4 0v5h2V9h2v3h2V8h-1V7h-2v1H9V7z"
} as const;

type FavoriteId = (typeof favorites)[number]["id"];

function FavoriteIcon({ id }: { id: FavoriteId }) {
  if (id === "source") return <ApplicationIcon name="repository" />;
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={favoriteIcons[id]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export default function Safari() {
  const [address, setAddress] = useState("");
  const [rejected, setRejected] = useState(false);

  function openFavorite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entry = address.trim().toLowerCase().replace(/\/$/, "");
    const favorite = favorites.find(({ title, href }) => {
      const canonical = href.toLowerCase().replace(/\/$/, "");
      return (
        entry === title.toLowerCase() ||
        entry === canonical ||
        entry === canonical.slice("https://".length)
      );
    });
    if (!favorite) {
      setRejected(true);
      return;
    }

    setAddress(favorite.href);
    window.open(favorite.href, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="safari-browser" aria-label="Safari browser">
      <form
        className="safari-toolbar"
        aria-label="Browser toolbar"
        onSubmit={openFavorite}
      >
        <BracketButton
          aria-label="Favorites home"
          onClick={() => {
            setAddress("");
            setRejected(false);
          }}
        >
          <span aria-hidden="true">⌂</span>
        </BracketButton>
        <label className="safari-address">
          <ApplicationIcon name="globe" />
          <input
            type="text"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="off"
            aria-label="Favorite name or address"
            aria-invalid={rejected || undefined}
            aria-describedby={rejected ? "safari-address-error" : undefined}
            placeholder="Enter a favorite name or address"
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setRejected(false);
            }}
          />
        </label>
        <BracketButton type="submit">Open</BracketButton>
      </form>

      <div className="safari-home">
        {rejected && (
          <p id="safari-address-error" className="safari-error" role="status">
            Choose a saved favorite or enter its address.
          </p>
        )}
        <TerminalHeading level={1}>Favorites</TerminalHeading>
        <ul className="safari-favorites">
          {favorites.map(({ id, title, href }) => (
            <li key={id}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="safari-favorite"
              >
                <span className="safari-favorite-icon">
                  <FavoriteIcon id={id} />
                </span>
                <span>{title}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="safari-hint">Favorites open in a new browser tab.</p>
      </div>
    </section>
  );
}
