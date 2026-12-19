import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminProspecting from "@/pages/admin/AdminProspecting";

export const Route = createFileRoute("/admin/prospektering")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminProspecting />
    </ProtectedRoute>
  ),
});
