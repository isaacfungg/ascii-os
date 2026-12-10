export type SessionScreen = "login" | "desktop" | "off" | "sleep" | "boot" | "starting";
export type SessionEvent =
  | "enter"
  | "lock"
  | "shutdown"
  | "restart"
  | "black-hole-restart"
  | "sleep"
  | "power"
  | "booted";

export function transitionSession(
  screen: SessionScreen,
  event: SessionEvent
): SessionScreen {
  if (event === "black-hole-restart" && screen === "desktop") return "starting";

  if (screen === "login" || screen === "desktop") {
    switch (event) {
      case "enter":
        return screen === "login" ? "starting" : "desktop";
      case "lock":
        return "login";
      case "shutdown":
        return "off";
      case "restart":
        return "boot";
      case "sleep":
        return "sleep";
    }
  }

  if (event === "power" && screen === "off") return "boot";
  if (event === "power" && screen === "sleep") return "login";
  if (event === "booted" && screen === "boot") return "login";
  if (event === "booted" && screen === "starting") return "desktop";
  return screen;
}
