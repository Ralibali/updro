import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminSettings from "@/pages/admin/AdminSettings";

export const Route = createFileRoute("/admin/installningar")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminSettings />
    </ProtectedRoute>
  ),
});
