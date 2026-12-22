// ported from main.tsx
import "@/lib/initGa4";

import { lazy, Suspense, useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  redirect,
  Scripts,
  type ErrorComponentProps,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";

import appCss from "../app.css?url";
import AccountQueryProvider from "@/components/AccountQueryProvider";
import CookieConsent from "@/components/CookieConsent";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import RouteSeoGuard from "@/components/RouteSeoGuard";
import SkipToContent from "@/components/SkipToContent";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { usePageTracking } from "@/hooks/usePageTracking";
import { initAttribution } from "@/lib/attribution";
import { reloadOnceForNewDeploy } from "@/lib/chunkReload";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { getSeoHead } from "@/lib/seoHead.functions";
import { canonicalPagePath } from "@/lib/seoRedirects";
import type { StaticHeadData } from "@/lib/seoStatic";
import NotFound from "@/pages/NotFound";

const AdminToaster = lazy(() => import("@/components/ui/toaster").then((module) => ({ default: module.Toaster })));
function AdminToastNotifications() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return /^\/admin(?:\/|$)/i.test(pathname) ? (
    <Suspense fallback={null}>
      <AdminToaster />
    </Suspense>
  ) : null;
}

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);
const PageTracker = () => {
  usePageTracking();
  return null;
};

const DEFAULT_TITLE = "Updro";
const HOME_HERO_PRELOAD = {
  rel: "preload",
  as: "image",
  href: "/images/home/studio-hero.webp",
  imageSrcSet: "/images/home/studio-hero-small.webp 720w, /images/home/studio-hero.webp 1450w",
  imageSizes: "(min-width: 1264px) 1200px, (max-width: 767px) calc(100vw - 32px), calc(100vw - 64px)",
  fetchPriority: "high",
} as const;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Old and non-canonical addresses answer with a real redirect before any page renders.
  beforeLoad: ({ location }) => {
    const target = canonicalPagePath(location.pathname);
    if (target) {
      throw redirect({
        to: target as never,
        search: location.search as never,
        hash: location.hash,
        replace: true,
        statusCode: 301,
      });
    }
  },
  // Title, description, canonical and schema come from the server-side page catalogue, so the
  // first HTML response carries them. After that the pages keep their own tags up to date
  // (setSEOMeta), which is why this loader does not run again on in-app navigation.
  loader: ({ location }): Promise<StaticHeadData | null | undefined> => getSeoHead({ data: location.pathname }),
  staleTime: Infinity,
  head: ({ loaderData }) => {
    const seo: StaticHeadData | null = loaderData ?? null;
    // Only pages in the catalogue belong in search results. A failed lookup (undefined) adds no
    // directive, so a short outage never tells Google to drop a real page.
    const unlisted = loaderData === null;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "google-site-verification", content: "p2qmEcIRbBAx5-1VLLXPCPIIQHJLvm3zlH8AyWYVIic" },
        { name: "viewport", content: "width=device-width, initial-scale=1.0" },
        { httpEquiv: "X-UA-Compatible", content: "IE=edge" },
        { title: seo?.title ?? DEFAULT_TITLE },
        ...(seo
          ? [
              { name: "description", content: seo.description },
              { name: "robots", content: seo.robots },
              { property: "og:type", content: seo.ogType },
              { property: "og:url", content: seo.canonical },
              { property: "og:title", content: seo.title },
              { property: "og:description", content: seo.description },
              { property: "og:image", content: seo.ogImage },
              { name: "twitter:image", content: seo.ogImage },
              { name: "twitter:title", content: seo.title },
              { name: "twitter:description", content: seo.description },
            ]
          : []),
        ...(unlisted ? [{ name: "robots", content: "noindex, follow" }] : []),
        { name: "author", content: "Updro – Aurora Media AB" },
        { property: "og:site_name", content: "Updro" },
        { property: "og:locale", content: "sv_SE" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "theme-color", content: "#111111" },
        { name: "msapplication-TileColor", content: "#111111" },
      ],
      links: [
        ...(seo?.path === "/" ? [HOME_HERO_PRELOAD] : []),
        { rel: "stylesheet", href: appCss },
        ...(seo ? [{ rel: "canonical", href: seo.canonical }] : []),
        { rel: "dns-prefetch", href: "https://opgjoevvlwhsddscqmpe.supabase.co" },
        { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon.png" },
        { rel: "icon", type: "image/svg+xml", sizes: "any", href: "/favicon.svg" },
        { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "alternate", type: "application/rss+xml", title: "Updro – Artiklar", href: "https://updro.se/rss.xml" },
        { rel: "sitemap", type: "application/xml", href: "https://updro.se/sitemap-index.xml" },
      ],
      scripts: seo
        ? [
            {
              type: "application/ld+json",
              id: "updro-static-schema",
              "data-updro-seo-route": seo.path,
              children: seo.jsonLd,
            },
          ]
        : [],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" dir="ltr" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <noscript>
          <main style={{ padding: "2rem", fontFamily: "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" }}>
            <p>Aktivera JavaScript för att använda alla funktioner på Updro.</p>
          </main>
        </noscript>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // ported from main.tsx
  useEffect(() => {
    // A tab opened before a deploy may request chunks that no longer exist.
    // Reload once to pick up the new build instead of showing the error screen.
    const onPreloadError = (event: Event) => {
      if (reloadOnceForNewDeploy()) event.preventDefault();
    };
    window.addEventListener("vite:preloadError", onPreloadError);
    // Restore attribution only when a valid marketing choice already exists.
    initAttribution();
    return () => window.removeEventListener("vite:preloadError", onPreloadError);
  }, []);

  return (
    <PageErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <TooltipProvider>
            <Sonner />
            <AdminToastNotifications />
            <AuthProvider>
              <AccountQueryProvider>
                <MotionConfig reducedMotion="user">
                  <SkipToContent />
                  <PageTracker />
                  <RouteSeoGuard />
                  <Suspense fallback={<PageLoader />}>
                    <div>
                      <Outlet />
                    </div>
                  </Suspense>
                  <CookieConsent />
                </MotionConfig>
              </AccountQueryProvider>
            </AuthProvider>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </PageErrorBoundary>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <h1 className="font-display text-2xl text-foreground">Sidan kunde inte laddas</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Något gick fel hos oss. Försök igen eller gå till startsidan.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Försök igen
          </button>
          <Link to="/" className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground">
            Till startsidan
          </Link>
        </div>
      </div>
    </div>
  );
}
