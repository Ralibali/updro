import { createFileRoute } from "@tanstack/react-router";
import HjalpMedHemsidaPage from "@/pages/seo/HjalpMedHemsidaPage";

export const Route = createFileRoute("/hjalp-med-hemsida")({
  component: HjalpMedHemsidaPage,
});
