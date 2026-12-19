import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminAuditLog from "@/pages/admin/AdminAuditLog";

export const Route = createFileRoute("/admin/audit")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminAuditLog />
    </ProtectedRoute>
  ),
});
