import { createFileRoute } from "@tanstack/react-router";
import { Notificacoes } from "@/components/notificacoes";

export const Route = createFileRoute("/_authenticated/aluno/notificacoes")({
  component: Pagina,
});

function Pagina() {
  const { conta } = Route.useRouteContext();
  return <Notificacoes userId={conta.userId} />;
}
