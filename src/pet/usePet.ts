import { useEffect, useRef, useState } from "react";
import { useAnimationPreferences } from "~/shell/animation-preferences";
import {
  createPet,
  minute,
  readPet,
  updatePet,
  type PetAction,
  type PetPose
} from "./progress";

const key = `ascii-os:neko-progress:v1:${new URL(".", document.baseURI).pathname}`;
const activities = ["blink", "walk", "stretch"] as const;
const actionPoses: Partial<Record<PetAction["type"], PetPose>> = {
  feed: "eat",
  pet: "happy",
  clean: "happy",
  toy: "play",
  reward: "happy"
};

function restorePet() {
  const now = Date.now();
  try {
    return updatePet(readPet(localStorage.getItem(key), now), { type: "tick" }, now);
  } catch {
    return createPet(now);
  }
}

export function usePet(hidden: boolean) {
  const [pet, setPet] = useState(restorePet);
  const [reaction, setReaction] = useState<PetPose>("idle");
  const current = useRef(pet);
  const reactionTimer = useRef<number>();
  const motion = useAnimationPreferences((state) => state.preference);

  const act = (action: PetAction) => {
    const previous = current.current;
    const next = updatePet(previous, action, Date.now());
    if (next !== previous) {
      current.current = next;
      setPet(next);
      const pose = actionPoses[action.type];
      if (pose) {
        setReaction(pose);
        window.clearTimeout(reactionTimer.current);
        reactionTimer.current = window.setTimeout(
          () => setReaction("idle"),
          pose === "play" ? 2500 : 1400
        );
      }
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pet));
    } catch {
      // The current session still works when storage is unavailable.
    }
  }, [pet]);

  useEffect(() => () => window.clearTimeout(reactionTimer.current), []);

  useEffect(() => {
    if (hidden) return;
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      const previous = current.current;
      const next = updatePet(previous, { type: "tick" }, now);
      current.current = next;
      setPet(next);
      const delay = next.sleepUntil > now ? next.sleepUntil - now : minute;
      timer = window.setTimeout(sync, delay);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [hidden, pet.sleepUntil]);

  useEffect(() => {
    if (hidden || motion === "off") {
      setReaction((pose) =>
        activities.some((activity) => activity === pose) ? "idle" : pose
      );
      return;
    }
    let timer: number;
    let reset: number;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const schedule = () => {
      window.clearTimeout(timer);
      window.clearTimeout(reset);
      setReaction((pose) =>
        activities.some((activity) => activity === pose) ? "idle" : pose
      );
      if (document.hidden || media.matches) return;
      timer = window.setTimeout(
        () => {
          const next = activities[Math.floor(Math.random() * activities.length)];
          setReaction((pose) => (pose === "idle" ? next : pose));
          reset = window.setTimeout(() => {
            setReaction((pose) => (pose === next ? "idle" : pose));
            schedule();
          }, 1500);
        },
        7500 + Math.random() * (motion === "subtle" ? 20_000 : 11_000)
      );
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    media.addEventListener("change", schedule);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(reset);
      document.removeEventListener("visibilitychange", schedule);
      media.removeEventListener("change", schedule);
    };
  }, [hidden, motion]);

  return { pet, pose: pet.sleepUntil > Date.now() ? ("sleep" as const) : reaction, act };
}
