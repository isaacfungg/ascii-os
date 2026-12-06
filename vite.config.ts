import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import unocss from "unocss/vite";
import autoImport from "unplugin-auto-import/vite";
import path from "path";

const resourcePolicy = [
  "default-src 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'self'",
  "form-action 'none'",
  "font-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "style-src 'self' 'unsafe-inline'"
].join("; ");

const productionPolicy = `${resourcePolicy}; script-src 'self'; connect-src 'self'`;
const permissionsPolicy = "camera=(), microphone=(), geolocation=()";

// https://vitejs.dev/config/
export default defineConfig({
  base: "./",
  server: {
    headers: {
      "Content-Security-Policy": `${resourcePolicy}; script-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:`,
      "Permissions-Policy": permissionsPolicy
    }
  },
  preview: {
    headers: { "Permissions-Policy": permissionsPolicy }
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
