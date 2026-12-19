import { createFileRoute } from "@tanstack/react-router";
import AdsLandingPage from "@/pages/AdsLandingPage";

export const Route = createFileRoute("/jamfor-offerter")({
  component: AdsLandingPage,
});
