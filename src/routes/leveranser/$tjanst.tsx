import { createFileRoute, notFound } from "@tanstack/react-router";
import ServicePage from "@/pages/seo/ServicePage";

export const Route = createFileRoute("/leveranser/$tjanst")({
  loader: async ({ params }) => {
    const { getServiceBySlug } = await import("@/lib/seoAgencyData");
    if (!getServiceBySlug(params.tjanst)) throw notFound();
  },
  component: ServicePage,
});
