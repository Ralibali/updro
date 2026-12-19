import { createFileRoute, notFound } from "@tanstack/react-router";
import PillarPage from "@/components/seo/PillarPage";

export const Route = createFileRoute("/$category/")({
  // An unknown address answers 404 from the server instead of a 200 page that says "not found".
  loader: async ({ params }) => {
    const { findPillarPage } = await import("@/lib/seoData");
    if (!findPillarPage(params.category)) throw notFound();
  },
  component: PillarPage,
});
