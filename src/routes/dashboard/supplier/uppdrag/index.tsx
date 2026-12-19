import { createFileRoute } from "@tanstack/react-router";
import BrowseProjects from "@/pages/supplier/BrowseProjects";

export const Route = createFileRoute("/dashboard/supplier/uppdrag/")({
  component: BrowseProjects,
});
