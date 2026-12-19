import { createFileRoute } from "@tanstack/react-router";
import AgencyCategoryPage from "@/pages/seo/AgencyCategoryPage";

export const Route = createFileRoute("/byraer/kategori/$kategori")({
  component: AgencyCategoryPage,
});
