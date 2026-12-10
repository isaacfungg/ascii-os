import { useState, type RefObject } from "react";
import { BracketButton } from "~/shell/AsciiUI";
import { NekoBar, NekoPixel, type NekoGlyph } from "./NekoPixel";
import { gameNames, NekoGames } from "./NekoGames";
import {
  petGames,
  petItems,
  petStats,
  type Pet,
  type PetAction,
  type PetGame,
  type PetItem
} from "./progress";

export const petSections = [
  "Care",
  "Play",
  "Stats",
  "Inventory",
  "Customize",
  "Progress"
] as const;
export type PetSection = (typeof petSections)[number];
const sectionIcons: Record<PetSection, NekoGlyph> = {
  Care: "heart",
  Play: "game",
  Stats: "stats",
  Inventory: "bag",
  Customize: "bow",
  Progress: "trophy"
};
const items = Object.keys(petItems) as PetItem[];

export function NekoPanel({
  open,
  panel,
  onClose,
  pet,
  section,
  onSection,
  onAction,
  exploring,
  onToggleRoam,
  roamDisabled
}: {
  open: boolean;
  panel: RefObject<HTMLElement>;
  onClose: () => void;
  pet: Pet;
  section: PetSection;
  onSection: (section: PetSection) => void;
  onAction: (action: PetAction) => void;
  exploring: boolean;
  onToggleRoam: () => void;
  roamDisabled: boolean;
}) {
  const [game, setGame] = useState<PetGame>("catch");
  const asleep = pet.sleepUntil > Date.now();
  const age = Math.max(0, Math.floor((Date.now() - pet.born) / 86_400_000));
  const achievements = [
    { label: "First care", done: pet.interactions >= 1 },
    { label: "Best friends", done: pet.interactions >= 25 },
    { label: "Arcade regular", done: petGames.every((key) => pet.wins[key] > 0) },
    { label: "Style collector", done: pet.unlocked.length >= 3 }
  ];
  return (
    <aside
      id="neko-companion-panel"
      className="neko-panel"
      aria-label="Neko companion panel"
      aria-hidden={!open}
      data-open={open}
      ref={panel}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      {open && (
        <>
          <header className="neko-panel-header">
            <div>
              <span className="neko-panel-model">NEKO // EXP</span>
              <h2>{section}</h2>
            </div>
            <p className="neko-coin-count" aria-live="polite">
              <NekoPixel glyph="coin" />
              <span className="sr-only">Coins:</span> {pet.coins}
            </p>
            <button
              type="button"
              className="neko-icon-button"
              aria-label="Close companion panel"
              title="Fold in expansion"
              onClick={onClose}
            >
              <NekoPixel glyph="fold" />
            </button>
          </header>
          <nav className="neko-panel-nav" aria-label="Pet sections">
            {petSections.map((entry) => (
              <button
                type="button"
                className="neko-icon-button"
                key={entry}
                title={entry}
                aria-label={entry}
                aria-pressed={section === entry}
                onClick={() => onSection(entry)}
              >
                <NekoPixel glyph={sectionIcons[entry]} />
              </button>
            ))}
          </nav>
          {section === "Care" && (
            <div className="neko-panel-actions">
              <BracketButton
                disabled={!pet.food}
                onClick={() => onAction({ type: "feed" })}
              >
                <NekoPixel glyph="food" /> Feed ({pet.food})
              </BracketButton>
              <BracketButton onClick={() => onAction({ type: "pet" })}>
                <NekoPixel glyph="heart" /> Pet
              </BracketButton>
              <BracketButton onClick={() => onAction({ type: "clean" })}>
                <NekoPixel glyph="clean" /> Clean
              </BracketButton>
              <BracketButton
                disabled={asleep}
                onClick={() => onAction({ type: "sleep" })}
              >
                <NekoPixel glyph="sleep" /> {asleep ? "Sleeping…" : "Sleep"}
              </BracketButton>
              <BracketButton disabled={roamDisabled} onClick={onToggleRoam}>
                <NekoPixel glyph="cat" /> {exploring ? "Recall" : "Roam"}
              </BracketButton>
            </div>
          )}
          {section === "Play" && (
            <>
              <div className="neko-game-choices" role="group" aria-label="Minigames">
                {petGames.map((key) => (
                  <BracketButton
                    key={key}
                    aria-pressed={game === key}
                    onClick={() => setGame(key)}
                  >
                    {gameNames[key]}
                  </BracketButton>
                ))}
              </div>
              <NekoGames
                key={game}
                game={game}
                onReward={(key, score) => onAction({ type: "reward", game: key, score })}
              />
            </>
          )}
          {section === "Stats" && (
            <dl className="neko-stat-list">
              {petStats.map((stat) => (
                <div key={stat}>
                  <dt>{stat}</dt>
                  <dd>
                    <NekoBar value={pet[stat]} segments={10} /> {pet[stat]}%
                  </dd>
                </div>
              ))}
              <div>
                <dt>Age</dt>
                <dd>
                  {age} {age === 1 ? "day" : "days"}
                </dd>
              </div>
              <div>
                <dt>Interactions</dt>
                <dd>{pet.interactions}</dd>
              </div>
            </dl>
          )}
          {section === "Inventory" && (
            <>
              <div className="neko-panel-actions neko-inventory-actions">
                <BracketButton
                  disabled={!pet.food}
                  aria-label={`Use treat (${pet.food})`}
                  onClick={() => onAction({ type: "feed" })}
                >
                  <NekoPixel glyph="food" /> Treat ({pet.food})
                </BracketButton>
                <BracketButton
                  disabled={!pet.toy}
                  aria-label={`Use toy (${pet.toy})`}
                  onClick={() => onAction({ type: "toy" })}
                >
                  <NekoPixel glyph="toy" /> Toy ({pet.toy})
                </BracketButton>
              </div>
              <h3 className="neko-section-divider">Shop</h3>
              <ul className="neko-shop">
                {items.map((item) => {
                  const owned =
                    item !== "food" && item !== "toy" && pet.unlocked.includes(item);
                  return (
                    <li key={item}>
                      <span className="neko-shop-item">
                        <NekoPixel glyph={item} />
                        {petItems[item].name}
                      </span>
                      {owned ? (
                        <span className="neko-shop-owned">Owned</span>
                      ) : (
                        <BracketButton
                          disabled={pet.coins < petItems[item].cost}
                          aria-label={`Buy ${petItems[item].name} for ${petItems[item].cost} coins`}
                          onClick={() => onAction({ type: "buy", item })}
                        >
                          {petItems[item].cost}
                        </BracketButton>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {section === "Customize" && (
            <>
              <form
                className="neko-field"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = new FormData(event.currentTarget).get("name");
                  if (typeof name === "string") onAction({ type: "rename", name });
                }}
              >
                <label htmlFor="neko-pet-name">Pet name</label>
                <input
                  id="neko-pet-name"
                  name="name"
                  key={pet.name}
                  defaultValue={pet.name}
                  required
                  maxLength={16}
                />
                <BracketButton type="submit">Rename</BracketButton>
              </form>
              <h3 className="neko-section-divider">Appearances</h3>
              {pet.unlocked.length === 0 && (
                <p>Unlock appearances in the Inventory shop.</p>
              )}
              {pet.unlocked.map((item) => (
                <BracketButton
                  key={item}
                  aria-pressed={pet.equipped.includes(item)}
                  onClick={() => onAction({ type: "equip", item })}
                >
                  <NekoPixel glyph={item} /> {petItems[item].name}
                </BracketButton>
              ))}
            </>
          )}
          {section === "Progress" && (
            <>
              <h3>Achievements</h3>
              <ul className="neko-progress">
                {achievements.map(({ label, done }) => (
                  <li key={label}>
                    {done ? "[x]" : "[ ]"} {label}
                    <span className="sr-only">{done ? " achieved" : " locked"}</span>
                  </li>
                ))}
              </ul>
              <h3 className="neko-section-divider">Rewarded rounds</h3>
              <ul className="neko-progress">
                {petGames.map((key) => (
                  <li key={key}>
                    {gameNames[key]} · {pet.wins[key]}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </aside>
  );
}
