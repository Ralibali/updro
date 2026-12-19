import { createFileRoute } from "@tanstack/react-router";
import AgencyCityCategoryPage from "@/pages/seo/AgencyCityCategoryPage";

export const Route = createFileRoute("/byraer/$stad/$kategori")({
  component: AgencyCityCategoryPage,
});
