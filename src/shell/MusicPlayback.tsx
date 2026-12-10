import { createContext, useContext, type ReactNode } from "react";
import { music } from "~/configs";
import { useAudio } from "~/hooks/useAudio";

const Playback = createContext<ReturnType<typeof useAudio> | null>(null);

export function MusicPlaybackProvider({ children }: { children: ReactNode }) {
  const volume = useStore((state) => state.volume);
  const playback = useAudio(music.audio, volume / 100);
  return <Playback.Provider value={playback}>{children}</Playback.Provider>;
}

export function useMusicPlayback() {
  const playback = useContext(Playback);
  if (!playback) throw new Error("Music playback is unavailable outside the desktop");
  return playback;
}
