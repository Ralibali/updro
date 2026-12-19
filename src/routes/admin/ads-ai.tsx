import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminAdsAI from "@/pages/admin/AdminAdsAI";

export const Route = createFileRoute("/admin/ads-ai")({
  component: () => (
    <ProtectedRoute role="admin">
      <AdminAdsAI />
    </ProtectedRoute>
  ),
});
