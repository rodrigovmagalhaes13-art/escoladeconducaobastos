import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, Clock, GraduationCap, History, LayoutDashboard, Megaphone, UserCheck, UserRound, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AreaShell, type NavItem } from "@/components/area-shell";
import { Perfil } from "@/components/perfil";
import { Resumo } from "@/components/admin/resumo";
import { Contas } from "@/components/admin/contas";
import { Alunos } from "@/components/admin/alunos";
import { Instrutores } from "@/components/admin/instrutores";
import { Aulas } from "@/components/admin/aulas";
import { Horarios } from "@/components/admin/horarios";
import { Avisos } from "@/components/admin/avisos";
import { Registos } from "@/components/admin/registos";
import { destinoPorPapel } from "@/lib/papeis";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administração — Escola de Condução Bastos" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: ({ context }) => {
    if (context.conta.papel !== "admin") throw redirect({ to: destinoPorPapel(context.conta.papel) });
  },
  component: AdminArea,
});

type Seccao = "resumo" | "contas" | "alunos" | "instrutores" | "aulas" | "horarios" | "avisos" | "registos" | "perfil";

function AdminArea() {
  const { conta } = Route.useRouteContext();
  const [seccao, setSeccao] = useState<Seccao>("resumo");
  const { data: pendentes = 0 } = useQuery({
    queryKey: ["admin-contas", "contagem"],
    queryFn: async () => (await supabase.from("profiles").select("*", { count: "exact", head: true }).eq("estado", "pendente")).count ?? 0,
    refetchInterval: 60_000,
  });
  const items: NavItem[] = [
    { key: "resumo", label: "Dashboard", icon: LayoutDashboard },
    { key: "alunos", label: "Alunos", icon: Users },
    { key: "instrutores", label: "Instrutores", icon: GraduationCap },
    { key: "aulas", label: "Aulas", icon: CalendarDays },
    { key: "contas", label: "Contas", icon: UserCheck, badge: pendentes },
    { key: "horarios", label: "Horários", icon: Clock },
    { key: "avisos", label: "Avisos", icon: Megaphone },
    { key: "registos", label: "Registo de alterações", icon: History },
    { key: "perfil", label: "O meu perfil", icon: UserRound },
  ];
  return (
    <AreaShell classico area="Administração" subtitulo="Gestão completa da Escola de Condução Bastos." nome={conta.nome} email={conta.email} items={items} active={seccao} onSelect={(k) => setSeccao(k as Seccao)}>
      {seccao === "resumo" && <Resumo classico onVerContas={() => setSeccao("contas")} />}
      {seccao === "contas" && <Contas />}
      {seccao === "alunos" && <Alunos />}
      {seccao === "instrutores" && <Instrutores />}
      {seccao === "aulas" && <Aulas />}
      {seccao === "horarios" && <Horarios />}
      {seccao === "avisos" && <Avisos />}
      {seccao === "registos" && <Registos />}
      {seccao === "perfil" && <Perfil conta={conta} />}
    </AreaShell>
  );
}
