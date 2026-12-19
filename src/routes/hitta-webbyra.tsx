import { createFileRoute } from "@tanstack/react-router";
import { HittaWebbbyraPage } from "@/pages/seo/SEOLandingPages";

export const Route = createFileRoute("/hitta-webbyra")({
  component: HittaWebbbyraPage,
});
