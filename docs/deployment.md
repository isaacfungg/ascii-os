# Vercel release checklist

- Production origin is `https://www.isaac-fung.com/`. The Vite build uses it for the canonical URL, Open Graph URLs, sitemap, and the sitemap reference in `robots.txt`. Vercel preview builds use the production canonical URL and add `noindex` when `VERCEL_ENV=preview`.
- Vercel serves the static `dist/` directory. The desktop has one public route, `/`. App windows are opened from the shell, so no catch-all rewrite is needed. Missing files and direct app paths should return 404.
- Once a deployment is authorized, check `/`, `/sitemap.xml`, `/robots.txt`, `/manifest.json`, the favicon, the Open Graph image, and `/music/carrier-signal.wav` for a 200 and the appropriate content type. Confirm that `/resume`, `/portfolio/resume-placeholder.pdf`, and `/music/sunflower.mp3` return 404. Verify the preview's `noindex` and the production page's crawlability.
- The replacement Music track, **Carrier Signal**, is an original synthesized composition and recording made for ASCII OS. It contains no third-party samples and is distributed under the repository's MIT license. The removed commercial track and résumé placeholder remain in Git history. Deleting files from the current build does not remove them from history or older deployments.
- Pushing to a connected GitHub branch can trigger a Vercel preview automatically. Merge only after GitHub Actions and the Vercel preview check pass.

## Live verification before release

The apex `isaac-fung.com` should redirect to the canonical `www` host. After merging, verify that production serves the release and repeats the asset checks above. Review older deployment URLs if the withdrawn files must also be inaccessible there.

## Dependency review

The production dependency audit returned zero known advisories. The full audit returned 105 findings after updating `cross-spawn` to 7.1.0, with 50 high, 49 moderate, 6 low, and zero critical. The remaining findings are in development dependencies. Their scope includes build and install processes, so a clean production dependency audit alone does not clear that risk.

- **Vite and esbuild** have development-server exposure findings. Serve only the static output publicly. Keep local development servers loopback-only and plan a supported Vite toolchain upgrade. [Vite security advisories](https://github.com/vitejs/vite/security/advisories)
- **Rollup** has build-time and generated-output findings. Review the affected bundler features and update Rollup through a compatible Vite release. A production-only dependency audit does not cover the bundler. [Rollup advisories](https://github.com/rollup/rollup/security/advisories)
- **pnpm**, **Babel**, and other development tooling have separate install, build, or lint findings. Preserve the frozen lockfile, build trusted inputs in CI, and upgrade the toolchain before treating the full audit as clear. [pnpm advisories](https://github.com/pnpm/pnpm/security/advisories)
