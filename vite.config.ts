import { canonicalRouting } from './build/canonicalRouting'
import { prerender } from './build/prerender'
import { fetchPublicProfiles, fetchPublishedArticles } from './build/publicContent'
import { editorialPages } from './build/editorialPages'
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import type { Plugin } from "vite";
import {
  generateSectionSitemapXml,
  generateSitemapIndexXml,
  generateSitemapXml,
  getAllStaticSeoRoutes,
  type StaticSeoRoute,
  type SitemapSection,
  SITEMAP_SECTIONS,
} from "./src/lib/seoStatic";

function seoBuildPlugin(routes: StaticSeoRoute[]): Plugin {
  const indexable = routes.filter(route => !route.noindex)
  return {
    name: 'vite-plugin-updro-seo-build',
    configureServer(s) {
      s.middlewares.use(async (req, res, next) => {
        const url = req.url || '';
        const match = url.match(/^\/(sitemap(?:-[a-z]+)?|sitemap-index)\.xml(?:\?.*)?$/);
        if (!match) return next();
        try {
          const name = match[1];
          let xml: string | null = null;
          if (name === 'sitemap') xml = generateSitemapXml(indexable);
          else if (name === 'sitemap-index') xml = generateSitemapIndexXml(indexable);
          else xml = generateSectionSitemapXml(name.replace(/^sitemap-/, '') as SitemapSection, indexable);
          if (!xml) {
            res.statusCode = 404;
            res.end('Not found');
            return;
          }
          res.setHeader('Content-Type', 'application/xml; charset=utf-8');
          res.end(xml);
        } catch (e) {
          console.error('Sitemap generation error:', e);
          next(e);
        }
      });
    },
    async closeBundle() {
      const fs = await import('node:fs/promises');
      const distDir = path.resolve(process.cwd(), 'dist');

      const flat = generateSitemapXml(indexable);
      await fs.writeFile(path.join(distDir, 'sitemap.xml'), flat, 'utf8');

      const indexXml = generateSitemapIndexXml(indexable);
      await fs.writeFile(path.join(distDir, 'sitemap-index.xml'), indexXml, 'utf8');

      let sectionUrlCount = 0;
      for (const section of SITEMAP_SECTIONS) {
        const xml = generateSectionSitemapXml(section, indexable);
        if (!xml) continue;
        await fs.writeFile(path.join(distDir, `sitemap-${section}.xml`), xml, 'utf8');
        sectionUrlCount += (xml.match(/<url>/g) || []).length;
      }

      const flatCount = (flat.match(/<url>/g) || []).length;
      await prerender(distDir, routes);
      const noindexCount = routes.length - indexable.length;
      const routeCount = routes.length;
      console.log(`✅ SEO build: sitemap generated for ${flatCount} indexable URLs, ${sectionUrlCount} section URLs, ${noindexCount} noindex programmatic URLs, ${routeCount} registered routes`);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const publicUrl = env.VITE_SUPABASE_URL || 'https://opgjoevvlwhsddscqmpe.supabase.co';
  const publicKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wZ2pvZXZ2bHdoc2Rkc2NxbXBlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5NjQ4MjksImV4cCI6MjA4ODU0MDgyOX0.RzQd73CM17YP3tXgp3L9od0RvCS4oYJhyAvLP2t6fj4';
  const [profiles, articles] = command === 'build' && mode === 'production'
    ? await Promise.all([fetchPublicProfiles(publicUrl, publicKey), fetchPublishedArticles(publicUrl, publicKey)])
    : [[], []];
  const routes = getAllStaticSeoRoutes(profiles, articles);
  return {
    define: {
      __UPDRO_LOCAL_PROFILES__: JSON.stringify(profiles),
      __BUILD_TIMESTAMP__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
      __BUILD_REV__: JSON.stringify('react-chunk-fix-v2'),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(publicUrl),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(publicKey),
      'import.meta.env.VITE_SUPABASE_PROJECT_ID': JSON.stringify(env.VITE_SUPABASE_PROJECT_ID || 'opgjoevvlwhsddscqmpe'),
    },
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
    },
    build: {
      cssCodeSplit: true,
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        input: { index: path.resolve(__dirname, 'index.html'), app: path.resolve(__dirname, 'app.html') },
        output: {
          manualChunks: {
            // Only split libs that don't depend on React's runtime init order.
            'vendor-supabase': ['@supabase/supabase-js'],
          },
        },
      },
    },
    plugins: [
      react(),
      canonicalRouting(),
      mode === "development" && componentTagger(),
      editorialPages(routes.filter(route => !route.noindex).map(route => route.path)),
      seoBuildPlugin(routes),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
