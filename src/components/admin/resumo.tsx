import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarClock, Car, CheckCircle2, GraduationCap, Hourglass, UserCheck, UserPlus, Users, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toISODate } from "@/lib/booking";
import { Stat, Titulo, btnPrimario } from "@/components/ui-bastos";

async function n(q: PromiseLike<{ count: number | null }>) {
  return (await q).count ?? 0;
}

export function Resumo({ onVerContas, classico = false }: { onVerContas: () => void; classico?: boolean }) {
  const { data: s } = useQuery({
    queryKey: ["admin-estatisticas"],
    queryFn: async () => {
      const cab = { count: "exact", head: true } as const;
      const hoje = toISODate(new Date());
      const em7 = toISODate(new Date(Date.now() + 7 * 86400_000));
      const [alunos, comConta, pendentes, instrutores, teoricas, praticas, porDecidir, proximas, faltas, aprovados] = await Promise.all([
        n(supabase.from("alunos").select("*", cab)),
        n(supabase.from("alunos").select("*", cab).not("user_id", "is", null)),
        n(supabase.from("profiles").select("*", cab).eq("estado", "pendente")),
        n(supabase.from("instrutores").select("*", cab).eq("estado", "ativo")),
        n(supabase.from("aulas").select("*", cab).eq("tipo", "teorica").eq("estado", "concluida")),
        n(supabase.from("aulas").select("*", cab).eq("tipo", "pratica").eq("estado", "concluida")),
        n(supabase.from("aulas").select("*", cab).eq("estado", "pendente")),
        n(supabase.from("aulas").select("*", cab).in("estado", ["pendente", "aceite"]).gte("data", hoje).lte("data", em7)),
        n(supabase.from("aulas").select("*", cab).eq("estado", "falta")),
        n(supabase.from("exames").select("*", cab).eq("estado", "aprovado")),
      ]);
      return { alunos, comConta, pendentes, instrutores, teoricas, praticas, porDecidir, proximas, faltas, aprovados };
    },
  });
  const v = (x: number | undefined) => x ?? "—";
  return (
    <div>
      {!classico && <Titulo titulo="Resumo" sub="Estatísticas gerais da Escola de Condução Bastos." />}
      {!!s?.pendentes && (
        <div className="bg-warning/20 border border-warning/50 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold">{s.pendentes} {s.pendentes === 1 ? "registo aguarda" : "registos aguardam"} validação.</span>
          <button type="button" className={btnPrimario} onClick={onVerContas}>Validar contas</button>
        </div>
      )}
      {classico ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border border border-border">
          {[
            ["Alunos", s?.alunos], ["Instrutores ativos", s?.instrutores],
            ["Teóricas realizadas", s?.teoricas], ["Práticas realizadas", s?.praticas],
            ["Pedidos por decidir", s?.porDecidir], ["Alunos com conta", s?.comConta],
            ["Registos por validar", s?.pendentes], ["Aulas nos próximos 7 dias", s?.proximas],
            ["Faltas de comparência", s?.faltas], ["Exames aprovados", s?.aprovados],
          ].map(([label, valor]) => (
            <div key={label} className="bg-background p-4 sm:p-6 min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
              <div className="text-4xl font-extrabold tracking-tighter mt-2">{valor ?? "—"}</div>
            </div>
          ))}
        </div>
      ) : <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Alunos" valor={v(s?.alunos)} icon={Users} />
        <Stat label="Alunos com conta" valor={v(s?.comConta)} icon={UserCheck} />
        <Stat label="Registos por validar" valor={v(s?.pendentes)} icon={UserPlus} />
        <Stat label="Instrutores ativos" valor={v(s?.instrutores)} icon={GraduationCap} />
        <Stat label="Teóricas realizadas" valor={v(s?.teoricas)} icon={BookOpen} />
        <Stat label="Práticas realizadas" valor={v(s?.praticas)} icon={Car} />
        <Stat label="Pedidos por decidir" valor={v(s?.porDecidir)} icon={Hourglass} />
        <Stat label="Aulas nos próximos 7 dias" valor={v(s?.proximas)} icon={CalendarClock} />
        <Stat label="Faltas de comparência" valor={v(s?.faltas)} icon={XCircle} />
        <Stat label="Exames aprovados" valor={v(s?.aprovados)} icon={CheckCircle2} />
      </div>}
    </div>
  );
}
