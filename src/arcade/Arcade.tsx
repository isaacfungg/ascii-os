import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createProgressStorage } from "~/utils/progress-storage";
import { AsciiIllustration, BracketButton, TerminalHeading } from "~/shell/AsciiUI";
import { cartridges, playableGames, type CartridgeId } from "./games";
import { ArcadeSession } from "./ArcadeSession";
import { readArcadeRecords, recordArcadeScore } from "./records";
import "~/styles/arcade.css";

const key = `ascii-os:arcade:v1:${new URL(".", document.baseURI).pathname}`;

const arcadeRecords = createProgressStorage(key + ":records", readArcadeRecords);

const read = (suffix: string) => {
  try {
    return localStorage.getItem(key + suffix);
  } catch {
    return null;
  }
};
const write = (suffix: string, value: string) => {
  try {
    localStorage.setItem(key + suffix, value);
  } catch {
    /* Keep the session usable when storage is unavailable. */
  }
};

export default function Arcade() {
  const [selected, setSelected] = useState<CartridgeId>(cartridges[0].id);
  const [playing, setPlaying] = useState(false);
  const records = useSyncExternalStore(
    arcadeRecords.subscribe,
    arcadeRecords.getSnapshot
  );
  const [sound, setSound] = useState(() => read(":sound") === "on");
  const audio = useRef<AudioContext>();
  const cabinet = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLElement>(null);
  const hidden = useStore(
    ({ windows, activeWindowId }) => windows[activeWindowId ?? ""]?.appId !== "arcade"
  );
  const cartridge = cartridges.find((item) => item.id === selected) ?? cartridges[0];
  const game = playableGames[selected];
  const personal = records[selected];

  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
    },
    []
  );
  useEffect(() => write(":sound", sound ? "on" : "off"), [sound]);

  const beep = async (frequency: number) => {
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      if (ctx.state === "suspended") await ctx.resume();
      const now = ctx.currentTime;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + 0.09);
    } catch {
      /* Sound is optional when Web Audio is unavailable. */
    }
  };

  return (
    <section className="arcade" aria-label="ASCII Arcade" ref={surface}>
      <header className="arcade-header">
        <TerminalHeading>ASCII Arcade</TerminalHeading>
        <BracketButton
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound);
            if (!sound) void beep(440);
          }}
        >
          Sound {sound ? "on" : "off"}
        </BracketButton>
      </header>
      {playing ? (
        <ArcadeSession
          game={game}
          hidden={hidden}
          instructions={cartridge.instructions}
          onExit={() => {
            setPlaying(false);
            requestAnimationFrame(() => cabinet.current?.focus());
          }}
          onScore={(score) => {
            if (sound) void beep(660);
            void arcadeRecords.update((previous) =>
              recordArcadeScore(previous, selected, score)
            );
          }}
        />
      ) : (
        <div className="arcade-layout">
          <nav className="arcade-cartridges" aria-label="Game selection">
            {cartridges.map(({ id, title }, index) => (
              <BracketButton
                key={id}
                aria-pressed={id === selected}
                onClick={() => {
                  setSelected(id);
                  if (sound) void beep(330 + index * 65);
                }}
              >
                <span className="arcade-cartridge-index" aria-hidden="true">
                  0{index + 1}
                </span>{" "}
                {title}
              </BracketButton>
            ))}
          </nav>
          <section
            className="arcade-preview"
            aria-label={cartridge.title}
            aria-live="polite"
          >
            <h2>{cartridge.title}</h2>
            <AsciiIllustration art={cartridge.art} />
            <p>{cartridge.description}</p>
            <dl className="arcade-records" aria-label="Local personal records">
              <div>
                <dt>High score</dt>
                <dd>{personal?.best ?? "—"}</dd>
              </div>
              <div>
                <dt>Last score</dt>
                <dd>{personal?.latest ?? "—"}</dd>
              </div>
              <div>
                <dt>Rounds</dt>
                <dd>{personal?.rounds ?? 0}</dd>
              </div>
            </dl>
            <button
              type="button"
              ref={cabinet}
              className="ascii-button arcade-play"
              onClick={() => {
                if (sound) void beep(520);
                surface.current?.scrollTo({ top: 0 });
                setPlaying(true);
              }}
            >
              [ Play ]
            </button>
          </section>
          <section className="arcade-help" aria-label="Shared controls">
            <h2>Controls</h2>
            <p>
              <kbd>↑ ↓ ← →</kbd> / <kbd>WASD</kbd> move · <kbd>Space</kbd> act ·{" "}
              <kbd>P</kbd> pause · <kbd>Esc</kbd> exit
            </p>
            <p>Touch controls appear during play. Scores are saved on this device.</p>
          </section>
        </div>
      )}
    </section>
  );
}
