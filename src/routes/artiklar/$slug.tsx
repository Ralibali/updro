import { createFileRoute, notFound } from "@tanstack/react-router";
import ArticlePage from "@/components/seo/ArticlePage";
import { getPublicArticle } from "@/lib/publicPages.functions";

export const Route = createFileRoute("/artiklar/$slug")({
  // The text belongs in the first HTML response: AI crawlers do not run JavaScript, and Google
  // indexes a page faster when it does not have to. An unknown address answers 404.
  loader: async ({ params }) => {
    const result = await getPublicArticle({ data: params.slug })
      // The page then fetches the article itself and offers a retry.
      .catch(() => ({ kind: "unavailable" as const, more: [] }));
    if (result.kind === "missing") throw notFound();
    return result;
  },
  component: ArticleRoute,
});

function ArticleRoute() {
  const data = Route.useLoaderData();
  return <ArticlePage article={data.kind === "found" ? data.page : undefined} more={data.more} />;
}
