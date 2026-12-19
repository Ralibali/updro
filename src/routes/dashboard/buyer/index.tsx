import { createFileRoute } from "@tanstack/react-router";
import BuyerDashboard from "@/pages/buyer/BuyerDashboard";

export const Route = createFileRoute("/dashboard/buyer/")({
  component: BuyerDashboard,
});
