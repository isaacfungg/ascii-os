import type { StateCreator } from "zustand";

export interface UserSlice {
  typoraMd: string;
  setTyporaMd: (value: string) => void;
}

export const createUserSlice: StateCreator<UserSlice> = (set) => ({
  typoraMd:
    "# Scratch notes\n\nThis draft stays in this browser tab and is lost on reload.",
  setTyporaMd: (typoraMd) => set({ typoraMd })
});
