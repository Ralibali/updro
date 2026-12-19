import { createFileRoute } from "@tanstack/react-router";
import BrowseAgenciesPage from "@/pages/BrowseAgenciesPage";

export const Route = createFileRoute("/byraer/")({
  component: BrowseAgenciesPage,
});
