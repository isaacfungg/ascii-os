# ASCII OS roadmap

Phase status reflects the local repository and working tree. **Merged** means the work is in local `main`. **Local** means the implementation is present in the working tree and awaits integration. Planned scope is subject to review.

| Phase | Status | Verified implementation |
| --- | --- | --- |
| 0 and 0.1 — Baseline and stabilization | Merged | Baseline stabilization commit `1f4e9c9`, dedicated typecheck, and pnpm v9 lockfile. |
| 1 — Window manager | Merged | PR #1. Zustand owns the window lifecycle, focus, and viewport fitting. |
| 2 — Application registry | Merged | PR #2. Dock, Spotlight, and Launchpad use the shared registry and launch system. |
| 3 — Monochrome shell | Merged | PR #3. Monochrome desktop, static ASCII wallpaper and starfield, boot screen, and responsive chrome. |
| 4A — Portfolio apps and security hardening | Merged | PR #4. Portfolio apps and security restrictions established. See the [security and privacy review](security-privacy-review.md). |
| 4B — Terminal and shared virtual filesystem | Merged | PR #5. Browser-local scratch persistence, read-only bundled files, and app launching from Terminal. |
| 4C — Monaco IDE | Merged | PR #6 at `e1fee70`. Monaco shares the filesystem with Terminal. |
| 5 — Performance and cleanup | Local | `feat/optimization-cleanup` contains lazy desktop and editor loading, dependency and asset cleanup, and accessibility improvements. Production builds still report size warnings for lazy Monaco chunks. |
| 6 — Portfolio content | In progress locally | The approved About portrait, seven project entries including AffiniDock, and three résumé roles are present. About name and introduction and the Résumé app still use placeholders. Skills and verified contact links remain to be populated. Two projects still await screenshots. |
| 7–11 | Planned | The existing shell, static wallpaper and boot screen provide a baseline for the redesign and atmosphere work. |

## Phase 6 — Portfolio Content

- Finalize About, Projects, Experience, and Résumé content.
- Populate verified personal information, technical skills, and contact links in the typed content layer. Review which information is intended for public display.
- Preserve existing project descriptions and screenshots. Add missing screenshots when supplied and keep the Projects app and bundled project file consistent.

## Phase 7 — ASCII Visual Redesign

Use the supplied mockups as the primary visual references for a premium, text-native ASCII OS. The workspace shell concept shows a ruled desktop, compact title bars, prompt-like labels, dense monospace content, and a narrow-screen layout. Compare app-specific mockups when available and keep functional controls legible at every window size.

### 7A — Global Design System

Introduce ASCII-inspired window borders, controls and dividers, bracketed buttons, terminal-style headings, and reusable ASCII illustration components. Establish consistent typography, spacing, and hierarchy. Use subtle character-based motion where it serves the interface. See the [implementation plan](#phase-7a-implementation-plan).

### 7B — About

- Build a Neofetch-inspired system profile around the approved ASCII portrait.
- Present personal information as system properties.
- Add a subtle blinking cursor and brief text animations with static reduced-motion equivalents.

### 7C — Projects

- Create a distinct ASCII illustration for each project.
- Use grayscale card screenshots that transition to colour on hover. Show full-colour screenshots in expanded details.
- Use terminal-inspired navigation and cards. Preserve all existing project content and screenshots.

### 7D — Experience

- Use a Git-inspired branching timeline, ASCII illustrations, and terminal-style date labels.
- Make experience details expandable while keeping roles, organizations, and dates visible.

### 7E — Skills

- Add a hardware diagnostics-inspired app with a large ASCII retro computer.
- Group verified skills into languages, frameworks, libraries, and tools, with an ASCII illustration for each category.
- Use categories and skill names without arbitrary proficiency percentages.

### 7F — Contact

- Add a communication terminal with a large ASCII satellite dish, animated transmission signals, and decorative connection logs.
- Use verified contact and social links. Keep a backend or message submission service outside this phase unless separately approved.

### 7G — Remaining Applications

- **7G.1 — Settings.** BIOS setup with Appearance, Animations, Desktop, Sound and System sections. Includes individual CRT effect controls, Orbit and Starfield wallpapers, and the existing display, audio and simulated connectivity controls.
- **7G.2 — Launchpad and Spotlight.** Custom ASCII or monochrome pixel-art icons, a terminal-style launcher, and command-line-inspired search with keyboard navigation and clear selection.
- **7G.3 — Résumé.** Retro document viewer with an ASCII header and toolbar. Preserve PDF viewing and downloads.
- **7G.4 — Music.** Retro audio player with a reduced-motion-aware ASCII spectrum and bracketed controls. Preserve existing playback.
- **7G.5 — Remaining applications.** Apply consistent ASCII styling to Terminal, IDE, the file explorer, and other existing applications while preserving their behaviour.

Phases 7G.1 and 7G.2 are implemented. Phase 7G.3 is implemented with a retro PDF toolbar and a responsive, zoomable local preview. Phase 7G.4 is implemented with a shared audio player, a cassette illustration, and a real-time ASCII spectrum. Bear and Typora were retired before 7G.2. Saved scratch files remain available through Terminal and the IDE. Phase 7G.5 is implemented with a styled Terminal transcript, monochrome Monaco theme, and keyboard-navigable file explorer.

## Phase 8 — Desktop Atmosphere

Implemented. The orbit renderer rotates the illuminated surface without moving the ring or silhouette. The desktop includes staggered star twinkling, randomized ASCII shooting stars, comets, distant spacecraft, orbiting satellites, travelling ring highlights, and pointer parallax. BIOS Settings retain the wallpaper, CRT, and motion controls and add a separate desktop-effects toggle. Startup diagnostics display staged progress before desktop entry, with reduced-motion and hidden-tab handling.

## Phase 9 — Virtual Pet

- **9A — Desktop device.** Implemented. Neko lives in a rectangular pixel-art device with a lightly animated cat, three stat bars and physical-style buttons. Neko starts hidden and can be toggled from the Dock or BIOS Settings. Drag the shell or focus it and use the arrow keys. Position and progress are browser-local.
- **9B — Expandable side panel.** Implemented. The panel starts closed, follows the device and adapts to available space. Its sections cover care, games, stats, inventory and shop, customization and progression.
- **9C — Pet behaviour.** Implemented. Neko supports care, autonomous poses, three coin-earning minigames, unlockable appearances and browser-local progression. Inactivity only changes stats within gentle limits.

## Phase 10 — ASCII Arcade

- **10A — Arcade foundation.** Implemented locally for review. The Dock opens an Arcade cabinet with illustrated previews, shared game input, round controls, optional sound and browser-local personal records.
- **10B–10D — Arcade games.** Implemented locally for review. Orbit Patrol collects survey signals and navigates debris, Block Foundry fills cargo orders, and Circuit Runner routes through relay-operated gates. Each game shares keyboard and touch controls, round management and local personal records.

## Phase 11 — Production Engineering and Stabilization

- 11A implemented local data integrity and desktop recovery.
- 11B updated the build toolchain, added framing protection, and clarified simulated sign-in.
- 11C added production browser smoke tests to CI.
- 11D reduced wallpaper work and improved Neko roaming and UFO positioning.
- 11E improved keyboard focus, Terminal tab stops, Spotlight sizing, and battery reporting.
- 11F simplified Dock and editor state and added a static portfolio summary.
- Production deployment verification remains pending for these changes.

## Implementation constraints

- Preserve the current architecture, window manager, application registry, and shared virtual filesystem.
- Maintain security and privacy restrictions and original MIT attribution.
- Prefer locally bundled assets and reusable components. Avoid unnecessary dependencies.
- Maintain responsive layouts, keyboard access, and reduced-motion support.
- Use a separate feature branch for each implementation phase.
- Run tests, typecheck, lint, and the production build before review.

## Phase 7A implementation plan

**Entry condition.** Start after plan approval on a dedicated branch such as `feat/ascii-design-system`. Use the agreed, integrated baseline so Phase 5 and local portfolio edits do not become mixed into the redesign diff. Confirm the final mockup set before tuning individual screens. The workspace shell concept is the reference available for this proposal.

1. **Capture the baseline.** Record login, desktop, About, an active and inactive window, Terminal, a populated IDE workspace, and a narrow viewport. Record keyboard focus states and the production entry assets. Use the baseline to check that changing the visual chrome preserves sizing, stacking, scroll, and loading behaviour.
2. **Extend the existing shell tokens.** Keep IBM Plex Mono and the near-black and off-white palette. In `src/styles/ascii-shell.css`, centralize surface and text roles, border contrast, focus outlines, typography, spacing, and motion timings. Preserve the existing geometry variables used by Desktop and the window manager. Keep CSS borders for continuous outlines, with character corners or short ruled segments at the title bar and section boundaries. Verify those accents at narrow widths and text zoom.
3. **Establish shared primitives.** Extend `.os-action` for bracketed buttons so existing semantic buttons and links keep their labels and focus behaviour. Add shared terminal-style heading and divider treatments. Add a small ASCII illustration component under `src/shell/` that accepts text art, preserves whitespace, and supports either decorative or labelled artwork. Decorative brackets, separators, and glyphs stay outside accessible names. Keep project and app-specific illustrations for their respective subphases.
4. **Apply the system to shared desktop chrome.** Update `AppWindow.tsx`, top-bar chrome, and the dock styling with prompt-like labels, thin frames, and consistent active, inactive, hover, focus, and disabled states. Keep conventional icons wherever a character would be ambiguous. Leave window IDs, Zustand actions, drag and resize handles, dock wiring, and app launch behaviour intact. Use one existing app as a proof of the shared heading, divider, and action styles while retaining its content and layout.
5. **Add restrained motion and responsive rules.** Use a short CSS character accent for a state change such as an active-window prompt. Keep focus indication steady. Honor `prefers-reduced-motion` with a static presentation. Verify that decorative characters stay out of text flow where space is tight, the title ellipsizes before controls disappear, and control hit areas remain usable by touch. Avoid animation work in the window store or wallpaper renderer.
6. **Verify and present for review.** Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `git diff --check`. Smoke-test desktop and narrow layouts, keyboard navigation and focus return, window move/resize/minimize/maximize/restore, reduced motion, and Terminal/IDE shared-file access. Check focus visibility, contrast, text zoom, horizontal overflow, and startup bundle size against the baseline. Share desktop and narrow-screen screenshots for comparison with the mockups.

**Review boundary.** Phase 7A delivers the shared visual system and shell chrome. The app-specific treatments in 7B–7G, wallpaper and boot enhancements, virtual pet, and arcade have their own review stages.
