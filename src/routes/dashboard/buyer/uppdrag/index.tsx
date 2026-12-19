import { createFileRoute } from "@tanstack/react-router";
import BuyerProjects from "@/pages/buyer/BuyerProjects";

export const Route = createFileRoute("/dashboard/buyer/uppdrag/")({
  component: BuyerProjects,
});
