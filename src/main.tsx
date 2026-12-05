import './lib/initGa4';
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/arimo/400.css";
import "@fontsource/arimo/700.css";
import "@fontsource-variable/archivo/standard.css";
import PageErrorBoundary from "./components/PageErrorBoundary";
import App from "./App.tsx";
import "./index.css";
import "./studio-design.css";
import "./workspace.css";
import { initAttribution } from "./lib/attribution";
import { reloadOnceForNewDeploy } from "./lib/chunkReload";

// A tab opened before a deploy may request chunks that no longer exist.
// Reload once to pick up the new build instead of showing the error screen.
window.addEventListener("vite:preloadError", event => {
  if (reloadOnceForNewDeploy()) event.preventDefault();
});

// Restore attribution only when a valid marketing choice already exists.
initAttribution();

const rootEl = document.getElementById("root")!;

// The build writes SEO fallback HTML into #root for crawlers.
// It is not a React-rendered tree, so hydrating it can leave visitors stuck on the fallback.
// Always clear the fallback and mount the real app for users.
rootEl.replaceChildren();
createRoot(rootEl).render(<PageErrorBoundary><App /></PageErrorBoundary>);

// PWA: registrera service worker för snabb uppstart och offline-stöd.
// Bara i produktion – i dev skulle cachen störa hot-reload.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* Offline-stöd är en bonus, aldrig ett blockerande fel. */
    });
  });
}
