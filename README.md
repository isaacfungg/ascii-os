# ASCII OS

A browser desktop that pairs an ASCII wallpaper with windowed portfolio apps, an application dock, and searchable launchers.

Built with React, Zustand, UnoCSS, TypeScript, and Vite on the [playground-macos](https://github.com/Renovamen/playground-macos) template.

## ASCII OS design direction

ASCII OS is a premium, minimalist desktop portfolio that pairs modern UI with retro computing aesthetics.

- Use black and off-white as the core palette, with monospace typography, thin borders, and clean window layouts.
- Use minimal monochrome icons and conventional UI controls where they improve usability.
- Reserve ASCII graphics for wallpapers, boot animations, decorative elements, and interactive experiences. Use conventional layouts and controls for the desktop and apps.
- Avoid dominant terminal-green palettes, neon effects, glassmorphism, and macOS branding.

The shell’s palette, spacing, and typography live in [ascii-shell.css](src/styles/ascii-shell.css). The static orbital wallpaper and boot artwork use the same [ASCII frame generator](src/shell/wallpaper.ts). IBM Plex Mono is distributed with its [SIL Open Font License](public/licenses/IBM-Plex-Mono-OFL.txt).

## Roadmap

See the [ASCII OS roadmap](docs/roadmap.md) for phase status, planned work, and the Phase 7A design system proposal.

## Portfolio content

Update the profile, projects, and career history in [src/portfolio/content.ts](src/portfolio/content.ts). Missing personal information is displayed as a placeholder. Project screenshots are served from [public/portfolio](public/portfolio).

The Résumé application is disabled in [src/apps/feature-flags.ts](src/apps/feature-flags.ts). To publish it again, set `applicationFeatures.resume` to `true`, add a PDF and preview approved for public distribution, and update their paths in the portfolio content.

See the [Phase 4A security and privacy review](docs/security-privacy-review.md) for app boundaries and deployment controls.

## Terminal workspace

Type `help` for the supported commands. Use `mkdir /scratch/notes`, `echo hello > /scratch/notes/draft.txt`, and `tree /scratch` to try the workspace. The terminal can launch registered window apps by ID with `open`. Up and Down browse session history, and Tab completes commands, app IDs, and unambiguous paths.

Bundled virtual files are read-only. Scratch files and directories are stored locally in the current browser and deployment path. Terminal and the IDE share these files. Run `resetfs --confirm` to clear scratch only. The terminal does not invoke an operating-system shell or access disk, network, or repository APIs.

## IDE

Open **IDE** from the dock or run `open vscode` in Terminal. Use Explorer to create a scratch file or folder. The welcome file opens in a lightweight preview. Select a file in Explorer or choose **Open in editor** to load Monaco. Saved files are available immediately in Terminal and persist in the current browser. Unsaved tabs stay in memory until saved or discarded. Select **Save** or press Ctrl/Cmd+S. If another app changes a file with unsaved edits, the IDE keeps your draft and asks you to reload the file before saving.

The IDE bundles Monaco and its workers with the application. [Monaco license](public/licenses/Monaco-Editor-MIT.txt).

## Usage

Clone the repo and install dependencies:

```bash
pnpm install
```

Start dev server (with hot reloading):

```bash
pnpm dev
```

Build for production with minification to the `dist` folder:

```bash
pnpm build
```


&nbsp;

## Changelog

- **Update 2023.06.26**: Improve [FaceTime](https://support.apple.com/en-us/HT208176).


- **Update 2021.12.05**: Simulated the device's actual battery state using [Battery API](https://developer.mozilla.org/en-US/docs/Web/API/Battery_Status_API), displaying 100% charge on [unsupported browsers](https://developer.mozilla.org/en-US/docs/Web/API/Battery_Status_API#browser_compatibility).

- **Update 2021.12.05**: Refactored for cleaner code by utilizing functional components and hooks. Refer to [this branch](https://github.com/Renovamen/playground-macos/tree/class-component) for the previous version implemented with class components.


&nbsp;

## Credits

- macOS
  - [Monterey](https://www.apple.com/macos/monterey/)
  - [Catalina](https://www.apple.com/bw/macos/catalina/)
- [macOS Icon Gallery](https://www.macosicongallery.com/)
- [sindresorhus/file-icon-cli](https://github.com/sindresorhus/file-icon-cli)
- [vivek9patel.github.io](https://github.com/vivek9patel/vivek9patel.github.io)


&nbsp;

## License

[MIT](LICENSE)
