// Only run in the opaque sandbox created by the consenting desktop.
const site = "https://www.isaac-fung.com";
if (location.origin === site && self.origin === "null" && parent !== self) {
  function start(event) {
    if (
      event.source !== parent ||
      event.origin !== site ||
      event.data !== "allow-analytics"
    )
      return;
    removeEventListener("message", start);
    // Sandboxed documents throw on cookie access. Treat cookies as unavailable.
    Object.defineProperty(document, "cookie", { get: () => "", set: () => {} });
    window.ldfdr = function (...args) {
      (window.ldfdr._q ||= []).push(args);
    };
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://sc.lfeeder.com/lftracker_v1_DzLR5a5BdOY8BoQ2.js";
    document.head.appendChild(script);
  }
  addEventListener("message", start);
}
