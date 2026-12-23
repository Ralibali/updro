import { createFileRoute, notFound } from "@tanstack/react-router";
import PriceGuidePage from "@/pages/PriceGuidePage";

export const Route = createFileRoute("/priser/$slug")({
  loader: async ({ params }) => {
    const { findPriceGuide } = await import("@/lib/priceGuideData");
    if (!findPriceGuide(params.slug)) throw notFound();
  },
  component: PriceGuidePage,
});
