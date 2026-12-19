import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminUsers from "@/pages/admin/AdminUsers";

export const Route = createFileRoute("/admin/anvandare/")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminUsers />
    </ProtectedRoute>
  ),
});
