import { createFileRoute } from "@tanstack/react-router";
import SupplierDashboard from "@/pages/supplier/SupplierDashboard";

export const Route = createFileRoute("/dashboard/supplier/")({
  component: SupplierDashboard,
});
