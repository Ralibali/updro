import { createFileRoute } from "@tanstack/react-router";
import ReferralPage from "@/pages/supplier/ReferralPage";

export const Route = createFileRoute("/dashboard/supplier/bjud-in")({
  component: ReferralPage,
});
