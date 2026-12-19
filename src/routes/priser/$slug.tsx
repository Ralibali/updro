import { createFileRoute } from "@tanstack/react-router";
import PriceGuidePage from "@/pages/PriceGuidePage";

export const Route = createFileRoute("/priser/$slug")({
  component: PriceGuidePage,
});
