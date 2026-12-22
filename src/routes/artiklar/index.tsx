import { createFileRoute } from "@tanstack/react-router";
import ArticlesIndex from "@/components/seo/ArticlesIndex";
import { getArticleSummaries } from "@/lib/publicPages.functions";

export const Route = createFileRoute("/artiklar/")({
  // Without the list (offline navigation) the page falls back to the articles in the bundle.
  loader: () => getArticleSummaries().catch(() => undefined),
  component: ArticlesRoute,
});

function ArticlesRoute() {
  return <ArticlesIndex initial={Route.useLoaderData()} />;
}
