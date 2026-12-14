import { useEffect } from "react";
import { create } from "zustand";
import { BracketButton } from "./AsciiUI";

const production =
  import.meta.env.PROD && location.origin === "https://www.isaac-fung.com";
const key = "ascii-os.analytics.v1";
type Choice = "allow" | "decline";

function readChoice() {
  try {
    const value = localStorage.getItem(key);
    if (value === "allow" || value === "decline") return value;
  } catch {
    return "decline";
  }
}

function enabled(choice: Choice | undefined) {
  return (
    production &&
    choice !== "decline" &&
    !("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true)
  );
}

const useConsent = create<{
  choice: Choice | undefined;
  temporary: boolean;
  choose: (choice: Choice) => void;
}>((set) => ({
  choice: production ? readChoice() : undefined,
  temporary: false,
  choose(choice) {
    try {
      localStorage.setItem(key, choice);
      set({ choice, temporary: false });
    } catch {
      set({ choice, temporary: true });
    }
  }
}));

export function AnalyticsSettings() {
  const { choice, choose, temporary } = useConsent();
  const active = enabled(choice);
  return (
    <>
      <h2>Privacy &amp; Analytics</h2>
      <p>
        Leadfeeder uses visit and IP data to identify companies visiting this portfolio.
      </p>
      <p role="status">
        {!production
          ? "Unavailable outside production"
          : !enabled(undefined)
            ? "Off · Global Privacy Control"
            : active
              ? choice === "allow"
                ? "On"
                : "On by default"
              : "Off"}
        {temporary && " · Could not save preference"}
      </p>
      {enabled(undefined) && (
        <BracketButton onClick={() => choose(active ? "decline" : "allow")}>
          {active ? "Disable analytics" : "Enable analytics"}
        </BracketButton>
      )}
      <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">
        Privacy policy
      </a>
    </>
  );
}

export function Analytics() {
  const { choice } = useConsent();
  useEffect(() => {
    if (!production) return;
    const sync = () => useConsent.setState({ choice: readChoice(), temporary: false });
    const storage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) sync();
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) sync();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  if (!enabled(choice)) return null;
  return (
    <iframe
      hidden
      title="Optional company analytics"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      src="/analytics.html"
      onLoad={(event) => {
        // Opaque sandbox origins require '*'. Send only the consent signal.
        if (enabled(useConsent.getState().choice))
          event.currentTarget.contentWindow?.postMessage("allow-analytics", "*");
      }}
    />
  );
}
