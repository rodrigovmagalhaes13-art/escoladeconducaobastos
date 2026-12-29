import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAulasAluno, useFicha, useInstrutoresNomes } from "@/hooks/use-dados";
import { formatDataISO, hm, inicioAula, podeCancelar } from "@/lib/booking";
import { TIPO_AULA } from "@/lib/estados";
import { Cartao, EstadoBadge, Titulo, Vazio, btnMini, btnPerigo, btnPrimario } from "@/components/ui-bastos";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/aluno/aulas")({
  component: MinhasAulas,
});

function MinhasAulas() {
  const { conta } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: ficha } = useFicha(conta.userId);
  const { data: aulas = [], isLoading } = useAulasAluno(ficha?.id);
  const { data: instrutores = [] } = useInstrutoresNomes();

  const agora = Date.now();
  const ativas = aulas
    .filter((a) => (a.estado === "pendente" || a.estado === "aceite") && inicioAula(a.data, a.hora).getTime() >= agora)
    .reverse();
  const historico = aulas.filter((a) => !ativas.includes(a));

  async function cancelar(id: string) {
    if (!window.confirm("Cancelar esta aula?")) return;
    const { error } = await supabase.rpc("cancelar_minha_aula", { _aula_id: id });
    if (error) { toast.error(error.message || "Não foi possível cancelar."); return; }
    toast.success("Aula cancelada.");
    await qc.invalidateQueries({ queryKey: ["aulas"] });
  }

  const linha = (a: (typeof aulas)[number], comAcoes: boolean) => (
    <li key={a.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center">
      <div className="min-w-0">
        <div className="font-bold capitalize truncate">{formatDataISO(a.data)} · {hm(a.hora)}</div>
        <div className="text-sm text-muted-foreground truncate">
          Aula {TIPO_AULA[a.tipo].toLowerCase()}{a.instrutor_id && ` · ${instrutores.find((i) => i.id === a.instrutor_id)?.nome ?? "Instrutor"}`}
        </div>
        {a.estado === "recusada" && <Link to="/aluno/marcar" className="text-xs text-primary underline">Escolher outro horário</Link>}
      </div>
      <div className="flex flex-col items-end gap-2">
        <EstadoBadge estado={a.estado} />
        {comAcoes && podeCancelar(a.data, a.hora) && <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => cancelar(a.id)}>Cancelar</button>}
      </div>
    </li>
  );

  return (
    <div>
      <Titulo titulo="As minhas aulas" sub="Pode cancelar uma aula até 24 horas antes do início."
        acao={<Link to="/aluno/marcar" className={btnPrimario}>Marcar aula</Link>} />
      {isLoading ? <p className="text-muted-foreground">A carregar…</p> : (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <Cartao titulo="Agendadas">
            {ativas.length === 0 ? <Vazio>Não tem aulas agendadas.</Vazio> : <ul className="divide-y divide-border">{ativas.map((a) => linha(a, true))}</ul>}
          </Cartao>
          <Cartao titulo="Histórico">
            {historico.length === 0 ? <Vazio>Ainda não tem histórico.</Vazio> : <ul className="divide-y divide-border">{historico.map((a) => linha(a, false))}</ul>}
          </Cartao>
        </div>
      )}
    </div>
  );
}
