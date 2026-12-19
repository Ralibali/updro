import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminAiVisibility from "@/pages/admin/AdminAiVisibility";

export const Route = createFileRoute("/admin/ai-synlighet")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminAiVisibility />
    </ProtectedRoute>
  ),
});
