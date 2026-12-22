import { createFileRoute, notFound } from "@tanstack/react-router";
import AgencyCityCategoryPage from "@/pages/seo/AgencyCityCategoryPage";

export const Route = createFileRoute("/byraer/$stad/$kategori")({
  loader: async ({ params }) => {
    const { getCategoryBySlug, getCityBySlug } = await import("@/lib/seoAgencyData");
    if (!getCityBySlug(params.stad) || !getCategoryBySlug(params.kategori)) throw notFound();
  },
  component: AgencyCityCategoryPage,
});
