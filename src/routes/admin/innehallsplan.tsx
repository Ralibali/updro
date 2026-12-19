import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminContentPlanner from "@/pages/admin/AdminContentPlanner";

export const Route = createFileRoute("/admin/innehallsplan")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminContentPlanner />
    </ProtectedRoute>
  ),
});
