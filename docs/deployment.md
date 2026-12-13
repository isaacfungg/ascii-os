# Vercel release checklist

- Production origin is `https://www.isaac-fung.com/`. The Vite build uses it for the canonical URL, Open Graph URLs, sitemap, and the sitemap reference in `robots.txt`. Vercel preview builds use the production canonical URL and add `noindex` when `VERCEL_ENV=preview`.
- Vercel serves the static `dist/` directory. The desktop is at `/` and the generated portfolio summary is at `/portfolio-summary.html`. Both URLs appear in the sitemap. App windows are opened from the shell, so no catch-all rewrite is needed. Missing files and direct app paths should return 404.
- Once a deployment is authorized, check `/`, `/portfolio-summary.html`, `/sitemap.xml`, `/robots.txt`, `/manifest.json`, the favicon, the Open Graph image, and `/music/carrier-signal.wav` for a 200 and the appropriate content type. Confirm that `/resume`, `/portfolio/resume-placeholder.pdf`, and `/music/sunflower.mp3` return 404. Verify the preview's `noindex` and the production page's crawlability.
- The replacement Music track, **Carrier Signal**, is an original synthesized composition and recording made for ASCII OS. It contains no third-party samples and is distributed under the repository's MIT license. The removed commercial track and résumé placeholder remain in Git history. Deleting files from the current build does not remove them from history or older deployments.
- Pushing to a connected GitHub branch can trigger a Vercel preview automatically. Merge only after GitHub Actions and the Vercel preview check pass.

## Live verification before release

The apex `isaac-fung.com` should redirect to the canonical `www` host. After merging, verify that production serves the release and repeats the asset checks above. Review older deployment URLs if the withdrawn files must also be inaccessible there.

## Dependency review

Phase 11B moved the build to Vite 6, Rollup 4 and a compatible UnoCSS release. CI now installs the pinned pnpm 10 version from `packageManager`. The redundant pnpm development dependency and the outdated `cross-spawn` override were removed. The lockfile resolves `cross-spawn` to 7.1.2. The Monaco DOMPurify override remains in place. The lint formatter's `tinypool` dependency is pinned to patched version 2.1.2.

The production dependency audit found zero known advisories. The full audit went from 105 findings to one moderate advisory. Both use the registry's advisory data at the time of validation.

- [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) applies to the legacy `glob` dependency resolved through ESLint's cache cleanup chain. The advisory concerns absolute ignore rules under brace-containing root or working-directory paths. ASCII OS serves static files and never calls this tool with visitor input. CI runs lint in the repository checkout, and the cache cleanup calls rimraf with glob matching disabled. Moving to a patched glob major through a compatible lint stack remains follow-up work.

Before deploying, check that the HTTP response includes `Content-Security-Policy: frame-ancestors 'none'`. That directive requires an HTTP header. The document CSP still controls scripts, workers and other resources. Confirm that the Monaco editor and JSON workers load from the same origin.
