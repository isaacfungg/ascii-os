import { useEffect } from "react";
import { create } from "zustand";
import { BracketButton } from "./AsciiUI";
import "./analytics.css";

const production =
  import.meta.env.PROD && location.origin === "https://www.isaac-fung.com";
const key = "ascii-os.analytics.v1";
type Choice = "allow" | "decline";

function readChoice() {
  try {
    const value = localStorage.getItem(key);
    if (value === "allow" || value === "decline") return value;
  } catch {
    // No tracking by default when storage is unavailable.
  }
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
  return (
    <>
      <h2>Privacy &amp; Analytics</h2>
      <p>
        Leadfeeder uses visit and IP data to identify companies visiting this portfolio.
      </p>
      <p role="status">
        {!production
          ? "Unavailable outside production"
          : choice === "allow"
            ? "Allowed"
            : "Off"}
        {temporary && " · Could not save preference"}
      </p>
      {production && (
        <BracketButton onClick={() => choose(choice === "allow" ? "decline" : "allow")}>
          {choice === "allow" ? "Withdraw consent" : "Allow analytics"}
        </BracketButton>
      )}
      <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">
        Privacy policy
      </a>
    </>
  );
}

export function Analytics() {
  const { choice, choose } = useConsent();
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
  if (!production || choice === "decline") return null;
  if (choice === "allow")
    return (
      <iframe
        hidden
        title="Optional company analytics"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        src="/analytics.html"
        onLoad={(event) => {
          // Opaque sandbox origins require '*'. Send only the consent signal.
          if (useConsent.getState().choice === "allow")
            event.currentTarget.contentWindow?.postMessage("allow-analytics", "*");
        }}
      />
    );
  return (
    <aside className="analytics-choice" aria-label="Optional analytics">
      <p>
        Allow Isaac Fung to use Leadfeeder to identify visiting companies from your IP
        address, browser and visit data? Change anytime in BIOS → Privacy.
      </p>
      <BracketButton onClick={() => choose("decline")}>Decline</BracketButton>
      <BracketButton onClick={() => choose("allow")}>Allow</BracketButton>
    </aside>
  );
}
