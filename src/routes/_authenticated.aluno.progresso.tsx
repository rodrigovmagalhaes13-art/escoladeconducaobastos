import { createFileRoute } from "@tanstack/react-router";
import { useAulasAluno, useExames, useFicha, useProgresso } from "@/hooks/use-dados";
import { calcularProgresso } from "@/lib/progresso";
import { TIPO_AULA, TIPO_EXAME, contaParaProgresso } from "@/lib/estados";
import { formatDataISO, hm } from "@/lib/booking";
import { Barra, Cartao, EstadoBadge, ExameBadge, Titulo, Vazio } from "@/components/ui-bastos";

export const Route = createFileRoute("/_authenticated/aluno/progresso")({
  component: Progresso,
});

function Progresso() {
  const { conta } = Route.useRouteContext();
  const { data: ficha } = useFicha(conta.userId);
  const { data: prog, isLoading } = useProgresso(ficha?.id);
  const { data: aulas = [] } = useAulasAluno(ficha?.id);
  const { data: exames = [] } = useExames(ficha?.id);

  if (isLoading || !prog) return <p className="text-muted-foreground">A carregar…</p>;
  const p = calcularProgresso(prog);
  const realizadas = aulas.filter((a) => contaParaProgresso(a.estado));
  const faltas = aulas.filter((a) => a.estado === "falta").length;

  return (
    <div>
      <Titulo titulo="O meu progresso" sub="Só as aulas assinaladas como realizadas contam para a formação." />
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Cartao titulo="Formação" acao={<span className="text-3xl font-extrabold tracking-tighter text-primary">{p.percentagem}%</span>}>
          <div className="space-y-5">
            <Barra label="Formação completa" valor={p.percentagem} max={100} />
            <Barra label="Aulas teóricas" valor={prog.teoricasRealizadas} max={prog.teoricasNecessarias} />
            <Barra label="Aulas práticas" valor={prog.praticasRealizadas} max={prog.praticasNecessarias} />
          </div>
          <dl className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-border text-center">
            {[["Teóricas em falta", p.teoricasEmFalta], ["Práticas em falta", p.praticasEmFalta], ["Faltas", faltas]].map(([l, v]) => (
              <div key={l}><dd className="text-3xl font-extrabold tracking-tighter">{v}</dd><dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{l}</dt></div>
            ))}
          </dl>
        </Cartao>

        <Cartao titulo="Exames">
          <ul className="divide-y divide-border">
            {(["teorico", "pratico"] as const).map((t) => {
              const lista = exames.filter((x) => x.tipo === t);
              return lista.length === 0 ? (
                <li key={t} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <span className="font-bold">{TIPO_EXAME[t]}</span><ExameBadge estado="por_marcar" />
                </li>
              ) : lista.map((e) => (
                <li key={e.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <div className="min-w-0">
                    <div className="font-bold">{TIPO_EXAME[t]}</div>
                    <div className="text-muted-foreground capitalize">{e.data ? formatDataISO(e.data) : "Data por definir"}{e.observacoes && ` · ${e.observacoes}`}</div>
                  </div>
                  <ExameBadge estado={e.estado} />
                </li>
              ));
            })}
          </ul>
        </Cartao>

        <Cartao titulo="Aulas realizadas na plataforma" className="lg:col-span-2">
          {realizadas.length === 0 ? <Vazio>Ainda não tem aulas realizadas registadas na plataforma.</Vazio> : (
            <ul className="divide-y divide-border">
              {realizadas.map((a) => (
                <li key={a.id} className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <span className="min-w-0 truncate capitalize"><span className="font-bold">{TIPO_AULA[a.tipo]}</span> · {formatDataISO(a.data)} · {hm(a.hora)}</span>
                  <EstadoBadge estado={a.estado} />
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </div>
  );
}
