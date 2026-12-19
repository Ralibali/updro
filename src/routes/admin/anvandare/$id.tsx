import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminUserDetail from "@/pages/admin/AdminUserDetail";

export const Route = createFileRoute("/admin/anvandare/$id")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminUserDetail />
    </ProtectedRoute>
  ),
});
