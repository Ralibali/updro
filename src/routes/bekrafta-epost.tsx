import { createFileRoute } from "@tanstack/react-router";
import ConfirmEmailPage from "@/pages/ConfirmEmailPage";

export const Route = createFileRoute("/bekrafta-epost")({
  component: ConfirmEmailPage,
});
