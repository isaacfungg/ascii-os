export interface SessionActions {
  enterDesktop: () => void;
  lock: () => void;
  shutDown: () => void;
  restart: () => void;
  sleep: () => void;
}

export {
  BearMdData,
  BearData,
  MusicData,
  TerminalData,
  UserData,
  WallpaperData,
  WebsitesData,
  SiteSectionData,
  SiteData
} from "./configs";
