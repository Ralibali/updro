import { createFileRoute, notFound } from "@tanstack/react-router";
import AgencyCategoryPage from "@/pages/seo/AgencyCategoryPage";

export const Route = createFileRoute("/byraer/kategori/$kategori")({
  loader: async ({ params }) => {
    const { getCategoryBySlug } = await import("@/lib/seoAgencyData");
    if (!getCategoryBySlug(params.kategori)) throw notFound();
  },
  component: AgencyCategoryPage,
});
