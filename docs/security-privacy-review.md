# Phase 4A security and privacy review

| Surface | Finding and current behavior |
| --- | --- |
| IDE | The GitHub1s frame delegated its content and any account UI to a third party. The IDE now displays a local placeholder. ASCII OS has no GitHub sign-in, OAuth flow, token field, or GitHub API client. |
| Browser demo | Arbitrary pages and search queries previously loaded in an unsandboxed frame. The app is now a curated link panel. Its public repository link opens only on activation in a separate tab with opener and referrer isolation. The destination controls its own account behavior. External favicons and automatic searches were removed. |
| Desktop entry | The old optional password was compared against client configuration. The desktop now uses a plain entry button and has no password setting or credential prompt. |
| Camera demo | Opening the app previously requested webcam access, and a minimized window could remain mounted with the camera active. The app now displays a local notice. Camera capture code, snapshot state, and the webcam dependency were removed. No microphone or geolocation calls are present. |
| Terminal | The old demo had a small built-in command set and mutated transcript DOM directly. The terminal now renders plain-text output and dispatches only the built-in virtual filesystem commands. Bundled files are copied into a read-only map. Writes are limited to named files directly inside `/scratch`, with bounded input and file count. Phase 4B shares scratch state with Typora and persists it locally between reloads. Bundled data remains separate and immutable. |
| Bear and Typora | Bear fetches only relative bundled Markdown with credentials omitted and redirects disabled. It renders image descriptions as text. Typora drafts stay in memory until reload unless the visitor explicitly saves to the shared local scratch workspace. The editor intercepts link activation, and the resource policy blocks third-party images and connections. |
| About, Projects, Experience, Résumé | Portfolio data, the screenshot, the preview image, and the PDF are bundled and read-only. Downloads go through the browser. The only external portfolio destination is the public source repository. |
| Other browser APIs | Audio uses a same-origin static file. Fullscreen is user initiated. The battery display reads browser-provided status locally. Wi-Fi, Bluetooth, and nearby sharing controls are simulations. |
| Deployment | The Actions deployment credential stays in CI. Checkout does not persist credentials, and the Deploy step runs only on pushes to `main`. The terminal and editor have no server, publication, or repository write integration. A source scan found no common GitHub token, private key, or AWS access key signatures. |

The production HTML includes a Content Security Policy that limits external resource requests, frames, plugins, and form submissions. Vite development and preview also send a Permissions Policy denying camera, microphone, and geolocation. A production host can add the same Permissions Policy as an HTTP response header. The shipped app itself contains no permission requests for those APIs.

This review covers the application source, configuration, and tested browser behavior. It does not assess the public repository destination, browser extensions, or the hosting provider's access logs.
