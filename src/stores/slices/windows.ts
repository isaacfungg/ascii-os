import type { StateCreator } from "zustand";
import { appBarHeight } from "../../utils/constants.js";

type Position = { x: number; y: number };

export interface WindowBounds extends Position {
  width: number;
  height: number;
}

interface WindowWorkspace {
  width: number;
  height: number;
  top: number;
  bottom: number;
}

interface OpenWindowOptions {
  appId: string;
  bounds: WindowBounds;
  aspectRatio?: number;
}

export interface WindowRecord extends OpenWindowOptions {
  id: string;
  mode: "normal" | "minimized" | "maximized";
}

export interface WindowSlice {
  windows: Record<string, WindowRecord>;
  windowOrder: string[];
  activeWindowId: string | null;
  windowWorkspace: WindowWorkspace;
  setWindowWorkspace: (workspace: WindowWorkspace) => void;
  openWindow: (options: OpenWindowOptions) => string;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  moveWindow: (id: string, position: Position) => void;
  resizeWindow: (id: string, bounds: WindowBounds) => void;
  resetWindows: () => void;
}

export function getWindowBounds(
  record: WindowRecord,
  workspace: WindowWorkspace
): WindowBounds {
  const { width, height, top, bottom } = workspace;
  if (record.mode === "maximized") return { x: 0, y: 0, width, height };

  const usableY = Math.min(top, Math.max(0, height - appBarHeight));
  const usableHeight = height - usableY;
  const bounds = record.bounds;
  let fittedWidth = Math.min(bounds.width, width);
  let fittedHeight = Math.min(bounds.height, usableHeight);

  if (record.aspectRatio && usableHeight > appBarHeight) {
    fittedWidth = Math.min(
      fittedWidth,
      (usableHeight - appBarHeight) * record.aspectRatio
    );
    fittedHeight = fittedWidth / record.aspectRatio + appBarHeight;
  }

  // A window can cover the Dock area, but its title bar needs to stay reachable.
  const maxAccessibleY = Math.max(
    usableY,
    height - bottom - Math.min(appBarHeight, fittedHeight)
  );
  const maxY = Math.min(height - fittedHeight, maxAccessibleY);

  return {
    x: Math.min(Math.max(0, bounds.x), width - fittedWidth),
    y: Math.min(Math.max(usableY, bounds.y), maxY),
    width: fittedWidth,
    height: fittedHeight
  };
}

function activate(state: WindowSlice, id: string) {
  return {
    activeWindowId: id,
    windowOrder: [...state.windowOrder.filter((item) => item !== id), id]
  };
}

function nextActive(windows: WindowSlice["windows"], order: string[]) {
  for (let index = order.length - 1; index >= 0; index--) {
    const id = order[index];
    if (windows[id].mode !== "minimized") return id;
  }
  return null;
}

export const createWindowSlice: StateCreator<WindowSlice> = (set, get) => {
  let nextId = 0;

  const setBounds = (id: string, bounds: Partial<WindowBounds>) =>
    set((state) => {
      const record = state.windows[id];
      if (!record || record.mode !== "normal") return state;
      return {
        windows: {
          ...state.windows,
          [id]: { ...record, bounds: { ...record.bounds, ...bounds } }
        }
      };
    });

  return {
    windows: {},
    windowOrder: [],
    activeWindowId: null,
    windowWorkspace: { width: 0, height: 0, top: 0, bottom: 0 },
    setWindowWorkspace: (windowWorkspace) => set({ windowWorkspace }),
    openWindow: (options) => {
      const state = get();
      const existing = Object.values(state.windows).find(
        (record) => record.appId === options.appId
      );
      if (existing) {
        if (existing.mode === "minimized") state.restoreWindow(existing.id);
        else state.focusWindow(existing.id);
        return existing.id;
      }

      const id = `window-${++nextId}`;
      set({
        ...activate(state, id),
        windows: {
          ...state.windows,
          [id]: { ...options, bounds: { ...options.bounds }, id, mode: "normal" }
        }
      });
      return id;
    },
    closeWindow: (id) =>
      set((state) => {
        if (!state.windows[id]) return state;
        const windows = { ...state.windows };
        delete windows[id];
        const windowOrder = state.windowOrder.filter((item) => item !== id);
        return {
          windows,
          windowOrder,
          activeWindowId:
            state.activeWindowId === id
              ? nextActive(windows, windowOrder)
              : state.activeWindowId
        };
      }),
    focusWindow: (id) =>
      set((state) => {
        const record = state.windows[id];
        if (!record || record.mode === "minimized" || state.activeWindowId === id) {
          return state;
        }
        return activate(state, id);
      }),
    minimizeWindow: (id) =>
      set((state) => {
        const record = state.windows[id];
        if (!record || record.mode !== "normal") return state;
        const windows = {
          ...state.windows,
          [id]: { ...record, mode: "minimized" as const }
        };
        return {
          windows,
          activeWindowId:
            state.activeWindowId === id
              ? nextActive(windows, state.windowOrder)
              : state.activeWindowId
        };
      }),
    restoreWindow: (id) =>
      set((state) => {
        const record = state.windows[id];
        if (!record || record.mode === "normal") return state;
        return {
          ...activate(state, id),
          windows: { ...state.windows, [id]: { ...record, mode: "normal" } }
        };
      }),
    maximizeWindow: (id) =>
      set((state) => {
        const record = state.windows[id];
        if (!record || record.mode !== "normal" || record.aspectRatio !== undefined) {
          return state;
        }
        return {
          ...activate(state, id),
          windows: { ...state.windows, [id]: { ...record, mode: "maximized" } }
        };
      }),
    moveWindow: (id, position) => setBounds(id, position),
    resizeWindow: (id, bounds) => setBounds(id, bounds),
    resetWindows: () => set({ windows: {}, windowOrder: [], activeWindowId: null })
  };
};
