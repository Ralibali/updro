// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";
import { publicSupabaseConfig } from "./src/lib/publicSupabaseConfig";
import { fetchPublicProfiles, fetchPublishedArticles } from "./build/publicContent";
import { editorialPages } from "./build/editorialPages";
import { getAllStaticSeoRoutes } from "./src/lib/seoStatic";

// Public agencies and published articles are read once per production build. The server
// uses them for sitemaps and page metadata; a failed read stops the build instead of
// publishing a site that looks as if it had no agencies or articles.
const isBuild = process.argv.includes("build");
const modeFlag = process.argv.indexOf("--mode");
const mode = modeFlag >= 0 ? (process.argv[modeFlag + 1] ?? "production") : isBuild ? "production" : "development";
const env = loadEnv(mode, process.cwd(), "");
const { origin: publicUrl, key: publicKey } = publicSupabaseConfig(env);
const [profiles, articles] =
  isBuild && mode === "production"
    ? await Promise.all([fetchPublicProfiles(publicUrl, publicKey), fetchPublishedArticles(publicUrl, publicKey)])
    : [[], []];
const routes = getAllStaticSeoRoutes(profiles, articles);

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    define: {
      __UPDRO_LOCAL_PROFILES__: JSON.stringify(profiles),
      __UPDRO_BUILD_ARTICLES__: JSON.stringify(articles),
      __BUILD_TIMESTAMP__: JSON.stringify(new Date().toISOString().slice(0, 16).replace("T", " ")),
      __BUILD_REV__: JSON.stringify("react-chunk-fix-v2"),
      // Hardcoded public fallbacks keep the app from rendering a white screen when env is missing.
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(publicUrl),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(publicKey),
      "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(env["VITE_SUPABASE_PROJECT_ID"] || "opgjoevvlwhsddscqmpe"),
    },
    plugins: [editorialPages(routes.filter((route) => !route.noindex).map((route) => route.path))],
  },
});
