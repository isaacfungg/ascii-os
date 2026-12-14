import { defineConfig, type HtmlTagDescriptor } from "vite";
import react from "@vitejs/plugin-react";
import unocss from "unocss/vite";
import autoImport from "unplugin-auto-import/vite";
import path from "path";
import { renderPortfolioSummary } from "./src/portfolio/summary";

const resourcePolicy = [
  "default-src 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-src https://www.isaac-fung.com/analytics.html",
  "worker-src 'self'",
  "form-action 'none'",
  "font-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "style-src 'self' 'unsafe-inline'"
].join("; ");

const productionPolicy = `${resourcePolicy}; script-src 'self'; connect-src 'self'`;
// frame-ancestors is only honored in an HTTP response header.
const framingPolicy = "frame-ancestors 'none'";
const permissionsPolicy = "camera=(), microphone=(), geolocation=()";

const productionOrigin = new URL("https://www.isaac-fung.com/");
const summaryUrl = new URL("portfolio-summary.html", productionOrigin);
const sitemapUrl = new URL("sitemap.xml", productionOrigin);
const indexable = process.env.VERCEL_ENV !== "preview";

// https://vitejs.dev/config/
export default defineConfig({
  base: "./",
  server: {
    headers: {
      "Content-Security-Policy": `${resourcePolicy}; script-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; ${framingPolicy}`,
      "Permissions-Policy": permissionsPolicy
    }
  },
  preview: {
    headers: {
      "Content-Security-Policy": framingPolicy,
      "Permissions-Policy": permissionsPolicy
    }
  },
  plugins: [
    {
      name: "production-content-security-policy",
      apply: "build",
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            attrs: { "http-equiv": "Content-Security-Policy", content: productionPolicy },
            injectTo: "head-prepend"
          }
        ];
      }
    },
    {
      name: "portfolio-seo",
      configureServer(server) {
        server.middlewares.use("/portfolio-summary.html", (_req, res) => {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(renderPortfolioSummary(summaryUrl, productionPolicy, false));
        });
      },
      transformIndexHtml(_html, context) {
        if (context.server) return [];
        const tags: HtmlTagDescriptor[] = [
          { tag: "link", attrs: { rel: "canonical", href: productionOrigin.href } },
          { tag: "meta", attrs: { property: "og:url", content: productionOrigin.href } },
          {
            tag: "meta",
            attrs: {
              property: "og:image",
              content: new URL("portfolio/ascii-os-desktop.jpg", productionOrigin).href
            }
          }
        ];
        if (!indexable) {
          tags.push({ tag: "meta", attrs: { name: "robots", content: "noindex" } });
        }
        return tags;
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "portfolio-summary.html",
          source: renderPortfolioSummary(summaryUrl, productionPolicy, indexable)
        });
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source:
            '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
            `  <url><loc>${productionOrigin.href}</loc></url>\n` +
            `  <url><loc>${summaryUrl.href}</loc></url>\n</urlset>\n`
        });
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source:
            "User-agent: *\nAllow: /\n" +
            (indexable ? `Sitemap: ${sitemapUrl.href}\n` : "")
        });
      }
    },
    unocss(),
    react(),
    autoImport({
      imports: ["react"],
      // Keep the browser Window global out of component auto-imports.
      ignore: ["Window"],
      ignoreDts: ["Window"],
      dts: "src/auto-imports.d.ts",
      dirs: ["src/hooks", "src/stores", "src/components/**"]
    })
  ],
  resolve: {
    alias: {
      "~/": `${path.resolve(__dirname, "src")}/`
    }
  }
});
