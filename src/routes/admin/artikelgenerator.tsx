import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminArticleGenerator from "@/pages/admin/AdminArticleGenerator";

export const Route = createFileRoute("/admin/artikelgenerator")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminArticleGenerator />
    </ProtectedRoute>
  ),
});
