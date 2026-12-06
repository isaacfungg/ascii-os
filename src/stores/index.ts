import { create } from "zustand";
import { createDockSlice, type DockSlice } from "./slices/dock";
import { createShellSlice, type ShellSlice } from "./slices/shell";
import { createSystemSlice, type SystemSlice } from "./slices/system";
import { createUserSlice, type UserSlice } from "./slices/user";
import { createWindowSlice, type WindowSlice } from "./slices/windows";

export const useStore = create<
  DockSlice & SystemSlice & UserSlice & WindowSlice & ShellSlice
>((...a) => ({
  ...createDockSlice(...a),
  ...createSystemSlice(...a),
  ...createUserSlice(...a),
  ...createWindowSlice(...a),
  ...createShellSlice(...a)
}));
