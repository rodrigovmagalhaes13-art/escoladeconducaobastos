import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Bell, CalendarPlus, LayoutDashboard, ListChecks, TrendingUp, UserRound } from "lucide-react";
import { AreaShell, type NavItem } from "@/components/area-shell";
import { useNotificacoes } from "@/hooks/use-dados";

export const Route = createFileRoute("/_authenticated/aluno")({
  head: () => ({ meta: [{ title: "Área de Aluno — Escola de Condução Bastos" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: ({ context }) => {
    if (!context.conta.papel) throw redirect({ to: "/pendente" });
    if (context.conta.papel !== "aluno") throw redirect({ to: "/auth", search: {} });
  },
  component: AlunoLayout,
});

function AlunoLayout() {
  const { conta } = Route.useRouteContext();
  const { data: notifs = [] } = useNotificacoes(conta.userId);
  const naoLidas = notifs.filter((n) => !n.lida).length;
  const items: NavItem[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/aluno" },
    { key: "marcar", label: "Marcar aula", icon: CalendarPlus, to: "/aluno/marcar" },
    { key: "aulas", label: "As minhas aulas", icon: ListChecks, to: "/aluno/aulas" },
    { key: "progresso", label: "O meu progresso", icon: TrendingUp, to: "/aluno/progresso" },
    { key: "notificacoes", label: "Notificações", icon: Bell, to: "/aluno/notificacoes", badge: naoLidas },
    { key: "perfil", label: "O meu perfil", icon: UserRound, to: "/aluno/perfil" },
  ];
  return (
    <AreaShell area="Área de Aluno" nome={conta.nome} email={conta.email} items={items}>
      <Outlet />
    </AreaShell>
  );
}
