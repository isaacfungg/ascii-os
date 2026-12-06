import type { StateCreator } from "zustand";

export interface ShellSlice {
  launchpadOpen: boolean;
  setLaunchpadOpen: (open: boolean) => void;
}

export const createShellSlice: StateCreator<ShellSlice> = (set) => ({
  launchpadOpen: false,
  setLaunchpadOpen: (launchpadOpen) => set({ launchpadOpen })
});
