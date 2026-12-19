import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminSuppliers from "@/pages/admin/AdminSuppliers";

export const Route = createFileRoute("/admin/byraer")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminSuppliers />
    </ProtectedRoute>
  ),
});
