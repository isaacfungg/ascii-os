import { create } from "zustand";

export const useNekoVisibility = create<{
  visible: boolean;
  toggle: () => void;
}>((set) => ({
  visible: false,
  toggle: () => set((state) => ({ visible: !state.visible }))
}));
