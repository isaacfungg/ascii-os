import type { StateCreator } from "zustand";
import { defaultDockSize } from "~/utils/constants";

export interface DockSlice {
  dockSize: number;
  dockMag: number;
  setDockSize: (v: number) => void;
  setDockMag: (v: number) => void;
}

export const createDockSlice: StateCreator<DockSlice> = (set) => ({
  dockSize: defaultDockSize,
  dockMag: 2,
  setDockSize: (v) => set(() => ({ dockSize: v })),
  setDockMag: (v) => set(() => ({ dockMag: v }))
});
