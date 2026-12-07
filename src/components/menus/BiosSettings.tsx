import { animationModes } from "~/shell/animation-mode";
import { useAnimationPreferences } from "~/shell/animation-preferences";
import { useRef, useState, type KeyboardEvent } from "react";
import { music } from "~/configs";
import {
  AsciiDivider,
  AsciiIndicator,
  AsciiStatus,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import "~/styles/bios-settings.css";

const tabs = ["System", "Display", "Network", "Audio"] as const;

function BiosToggle({
  label,
  pressed,
  onClick
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <div className="bios-row">
      <span>{label}</span>
      <BracketButton aria-label={label} aria-pressed={pressed} onClick={onClick}>
        {pressed ? "ON" : "OFF"}
      </BracketButton>
    </div>
  );
}

function BiosRange({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="bios-row bios-range">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      <span aria-hidden="true">
        <AsciiStatus>{value}%</AsciiStatus>
      </span>
    </label>
  );
}

export default function BiosSettings({
  playing,
  toggleAudio
}: {
  playing: boolean;
  toggleAudio: () => void;
}) {
  const preference = useAnimationPreferences((state) => state.preference);
  const setPreference = useAnimationPreferences((state) => state.setPreference);
  const [current, setCurrent] = useState(0);
  const tabList = useRef<HTMLDivElement>(null);
  const wifi = useStore((state) => state.wifi);
  const bluetooth = useStore((state) => state.bluetooth);
  const sharing = useStore((state) => state.airdrop);
  const dark = useStore((state) => state.dark);
  const brightness = useStore((state) => state.brightness);
  const fullscreen = useStore((state) => state.fullscreen);
  const volume = useStore((state) => state.volume);
  const settings = useStore.getState();

  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const positions: Record<string, number> = {
      ArrowLeft: (current + tabs.length - 1) % tabs.length,
      ArrowRight: (current + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    const next = positions[event.key];
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    setCurrent(next);
    tabList.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <section className="bios-settings" aria-label="Settings">
      <header>
        <TerminalHeading>System setup</TerminalHeading>
      </header>
      <AsciiDivider />
      <div
        className="bios-tabs"
        role="tablist"
        aria-label="Settings sections"
        ref={tabList}
        onKeyDown={navigate}
      >
        {tabs.map((name, index) => (
          <BracketButton
            key={name}
            role="tab"
            id={`bios-tab-${name}`}
            aria-controls={`bios-pane-${name}`}
            aria-selected={current === index}
            tabIndex={current === index ? 0 : -1}
            autoFocus={index === 0}
            onClick={() => setCurrent(index)}
          >
            {name}
          </BracketButton>
        ))}
      </div>
      {tabs.map((name, index) => (
        <div
          key={name}
          className="bios-pane"
          role="tabpanel"
          id={`bios-pane-${name}`}
          aria-labelledby={`bios-tab-${name}`}
          tabIndex={name === "System" ? 0 : undefined}
          hidden={current !== index}
        >
          {name === "System" && (
            <dl className="bios-system-info">
              <div>
                <dt>Environment</dt>
                <dd>
                  <AsciiIndicator delay={450} /> ASCII OS
                </dd>
              </div>
              <div>
                <dt>Runtime</dt>
                <dd>Browser desktop</dd>
              </div>
              <div>
                <dt>Workspace</dt>
                <dd>
                  <AsciiIndicator variant="pulse" delay={1250} /> Browser-local
                </dd>
              </div>
            </dl>
          )}
          {name === "Display" && (
            <>
              <BiosToggle
                label="Dark app appearance"
                pressed={dark}
                onClick={settings.toggleDark}
              />
              <BiosRange
                label="Brightness"
                value={brightness}
                onChange={settings.setBrightness}
              />
              <label className="bios-row">
                <span>Animations</span>
                <select
                  value={preference}
                  onChange={(event) => {
                    const mode = animationModes.find(
                      (item) => item === event.target.value
                    );
                    if (mode) setPreference(mode);
                  }}
                >
                  {animationModes.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode[0].toUpperCase() + mode.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="bios-row">
                <span>Fullscreen</span>
                <BracketButton onClick={() => settings.toggleFullScreen(!fullscreen)}>
                  {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                </BracketButton>
              </div>
            </>
          )}
          {name === "Network" && (
            <>
              <p>Simulated desktop controls</p>
              <BiosToggle label="Wi-Fi" pressed={wifi} onClick={settings.toggleWIFI} />
              <BiosToggle
                label="Bluetooth"
                pressed={bluetooth}
                onClick={settings.toggleBluetooth}
              />
              <BiosToggle
                label="Nearby sharing"
                pressed={sharing}
                onClick={settings.toggleAirdrop}
              />
            </>
          )}
          {name === "Audio" && (
            <>
              <BiosRange label="Volume" value={volume} onChange={settings.setVolume} />
              <div className="bios-row">
                <span>
                  {music.title} <small>{music.artist}</small>
                </span>
                <BracketButton
                  aria-label={playing ? "Pause music" : "Play music"}
                  onClick={toggleAudio}
                >
                  {playing ? "Pause" : "Play"}
                </BracketButton>
              </div>
            </>
          )}
        </div>
      ))}
      <AsciiDivider />
      <footer>
        <AsciiStatus>← →</AsciiStatus> Section <AsciiStatus>Esc</AsciiStatus> Close
      </footer>
    </section>
  );
}
