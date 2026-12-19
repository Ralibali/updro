import { createFileRoute } from "@tanstack/react-router";
import AgencyProfilePage from "@/pages/AgencyProfilePage";

export const Route = createFileRoute("/byra/$slug")({
  component: AgencyProfilePage,
});
