import { createFileRoute } from "@tanstack/react-router";
import SupplierOffers from "@/pages/supplier/SupplierOffers";

export const Route = createFileRoute("/dashboard/supplier/offerter")({
  component: SupplierOffers,
});
