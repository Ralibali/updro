import { createFileRoute } from "@tanstack/react-router";
import ProspectingPrivacyNoticePage from "@/pages/ProspectingPrivacyNoticePage";

export const Route = createFileRoute("/integritet/prospektering")({
  component: ProspectingPrivacyNoticePage,
});
