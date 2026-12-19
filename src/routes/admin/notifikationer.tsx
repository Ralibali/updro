import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminNotifications from "@/pages/admin/AdminNotifications";

export const Route = createFileRoute("/admin/notifikationer")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminNotifications />
    </ProtectedRoute>
  ),
});
