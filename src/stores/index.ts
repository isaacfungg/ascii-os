import { create } from "zustand";
import { createDockSlice, type DockSlice } from "./slices/dock";
import { createShellSlice, type ShellSlice } from "./slices/shell";
import { createSystemSlice, type SystemSlice } from "./slices/system";
import { createWindowSlice, type WindowSlice } from "./slices/windows";

export const useStore = create<DockSlice & SystemSlice & WindowSlice & ShellSlice>(
  (...a) => ({
    ...createDockSlice(...a),
    ...createSystemSlice(...a),
    ...createWindowSlice(...a),
    ...createShellSlice(...a)
  })
);
