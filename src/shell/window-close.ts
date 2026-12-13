import { createContext, type MutableRefObject } from "react";

// Applications can defer a title-bar close while they ask about unsaved work.
export type CloseGuard = (close: () => void) => void;
export const WindowCloseGuard = createContext<MutableRefObject<CloseGuard | null> | null>(
  null
);
