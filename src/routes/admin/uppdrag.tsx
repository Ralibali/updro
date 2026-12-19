import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminProjects from "@/pages/admin/AdminProjects";

export const Route = createFileRoute("/admin/uppdrag")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminProjects />
    </ProtectedRoute>
  ),
});
