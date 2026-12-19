import { createFileRoute } from "@tanstack/react-router";
import ProfilePage from "@/pages/ProfilePage";

export const Route = createFileRoute("/dashboard/supplier/profil")({
  component: ProfilePage,
});
