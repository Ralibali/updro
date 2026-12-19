import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminGuides from "@/pages/admin/AdminGuides";

export const Route = createFileRoute("/admin/guider")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminGuides />
    </ProtectedRoute>
  ),
});
