import { createFileRoute, notFound } from "@tanstack/react-router";
import SubPage from "@/components/seo/SubPage";

export const Route = createFileRoute("/$category/$sub")({
  // An unknown address answers 404 from the server instead of a 200 page that says "not found".
  loader: async ({ params }) => {
    const [{ findPillarPage, findSubPage }, { findCityServicePage }] = await Promise.all([
      import("@/lib/seoData"),
      import("@/lib/seoCities"),
    ]);
    // Both the editorial page and the legacy city template need a parent category.
    if (!findPillarPage(params.category)) throw notFound();
    if (!findSubPage(params.category, params.sub) && !findCityServicePage(params.category, params.sub)) throw notFound();
  },
  component: SubPage,
});
