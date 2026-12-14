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
    useConsent.getState().eligible &&
    choice === "allow" &&
    !("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true)
  );
}

const useConsent = create<{
  choice: Choice | undefined;
  temporary: boolean;
  eligible: boolean;
  checked: boolean;
  choose: (choice: Choice) => void;
}>((set) => ({
  choice: production ? readChoice() : undefined,
  temporary: false,
  eligible: false,
  checked: false,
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
  const { choice, choose, temporary, eligible, checked } = useConsent();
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
          : !checked
            ? "Checking availability"
            : !eligible
              ? "Unavailable in this region"
              : "globalPrivacyControl" in navigator &&
                  navigator.globalPrivacyControl === true
                ? "Off · Global Privacy Control"
                : active
                  ? choice === "allow"
                    ? "On"
                    : "On by default"
                  : "Off"}
        {temporary && " · Could not save preference"}
      </p>
      {production &&
        eligible &&
        !(
          "globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true
        ) && (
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
  const { choice, eligible } = useConsent();
  useEffect(() => {
    if (!production) return;
    const controller = new AbortController();
    fetch("/api/analytics-policy", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((policy) =>
        useConsent.setState({ eligible: policy.eligible === true, checked: true })
      )
      .catch(() => {
        if (!controller.signal.aborted)
          useConsent.setState({ eligible: false, checked: true });
      });
    return () => controller.abort();
  }, []);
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
  if (!eligible || !enabled(choice)) return null;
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
