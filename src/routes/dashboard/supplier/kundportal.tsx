import { createFileRoute } from "@tanstack/react-router";
import SupplierPortals from "@/pages/supplier/SupplierPortals";

export const Route = createFileRoute("/dashboard/supplier/kundportal")({
  component: SupplierPortals,
});
