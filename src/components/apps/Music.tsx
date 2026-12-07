import { useEffect, useState } from "react";
import { music } from "~/configs";
import { Spectrum } from "~/music/AsciiSpectrum";
import {
  AsciiDivider,
  AsciiPanel,
  AsciiStatus,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import { useMusicPlayback } from "~/shell/MusicPlayback";
import "~/styles/music.css";

function formatTime(value: number) {
  const seconds = Math.floor(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function Cassette({ playing }: { playing: boolean }) {
  return (
    <div
      className="ascii-art-frame music-cassette"
      data-playing={playing}
      aria-hidden="true"
    >
      <pre>
        {` .---------------------------------.
 |  [ A ]   ASCII AUDIO       .::  |
 | .-----------------------------. |
 | |   .----.  =======  .----.   | |
 | |   ( `}
        <span className="music-reel">+</span>
        {`  )  [::::]  ( `}
        <span className="music-reel">+</span>
        {`  )   | |
 | |   '----'  =======  '----'   | |
 | '-----------------------------' |
 |      /___________________\\      |
 '-----/_____________________\\-----'`}
      </pre>
    </div>
  );
}

export default function Music() {
  const { element, analyser, playing, toggle, failed } = useMusicPlayback();
  const volume = useStore((state) => state.volume);
  const setVolume = useStore((state) => state.setVolume);
  const minimized = useStore((state) =>
    Object.values(state.windows).some(
      (window) => window.appId === "music" && window.mode === "minimized"
    )
  );
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!element || minimized) return;

    const sync = () => {
      setPosition(element.currentTime);
      setDuration(Number.isFinite(element.duration) ? element.duration : 0);
    };
    const events = ["timeupdate", "loadedmetadata", "durationchange", "seeked"] as const;
    sync();
    events.forEach((event) => element.addEventListener(event, sync));
    return () => events.forEach((event) => element.removeEventListener(event, sync));
  }, [element, minimized]);

  return (
    <article className="music-app">
      <header className="music-header">
        <TerminalHeading level={1}>Music</TerminalHeading>
        <AsciiStatus>
          {playing ? "Playing" : failed ? "Error" : element ? "Paused" : "Ready"}
        </AsciiStatus>
      </header>
      <AsciiDivider />
      <div className="music-display">
        <Cassette playing={playing} />
        <AsciiPanel title="Spectrum">
          <Spectrum analyser={analyser} active={playing && !minimized} />
        </AsciiPanel>
      </div>
      <div className="music-track">
        <h2>{music.title}</h2>
        <p>{music.artist}</p>
      </div>
      <div className="music-controls">
        <BracketButton onClick={toggle}>{playing ? "Pause" : "Play"}</BracketButton>
        <label className="music-range">
          <span>Progress</span>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(position, duration)}
            disabled={!duration}
            aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
            onChange={(event) => {
              if (!element) return;
              const next = event.currentTarget.valueAsNumber;
              element.currentTime = next;
              setPosition(next);
            }}
          />
          <span aria-hidden="true">
            {formatTime(position)} / {formatTime(duration)}
          </span>
        </label>
        <label className="music-range">
          <span>Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            aria-valuetext={`${volume}%`}
            onChange={(event) => setVolume(event.currentTarget.valueAsNumber)}
          />
          <span aria-hidden="true">{volume}%</span>
        </label>
      </div>
      {failed && <p role="status">Playback stopped. Select Play to retry.</p>}
    </article>
  );
}
