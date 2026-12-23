import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel } from "@/components/admin/AdminPanel";

export const Route = createFileRoute("/painel-sulver")({
  component: AdminPanel,
  head: () => ({
    meta: [
      { title: "Painel privado — Sulver Design" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});
