import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { BookOpen, CalendarClock, Car, Hourglass } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAulasAluno, useAvisos, useExames, useFicha, useInstrutoresNomes, useNotificacoes, useProgresso } from "@/hooks/use-dados";
import { calcularProgresso } from "@/lib/progresso";
import { TIPO_AULA, TIPO_EXAME } from "@/lib/estados";
import { formatDataHora, formatDataISO, hm, inicioAula } from "@/lib/booking";
import { Barra, Cartao, EstadoBadge, ExameBadge, Stat, Vazio, btnPrimario, rotulo } from "@/components/ui-bastos";

export const Route = createFileRoute("/_authenticated/aluno/")({
  component: Dashboard,
});

function Dashboard() {
  const { conta } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: ficha, isLoading } = useFicha(conta.userId);
  const { data: aulas = [] } = useAulasAluno(ficha?.id);
  const { data: prog } = useProgresso(ficha?.id);
  const { data: exames = [] } = useExames(ficha?.id);
  const { data: instrutores = [] } = useInstrutoresNomes();
  const { data: avisos = [] } = useAvisos();
  const { data: notifs = [] } = useNotificacoes(conta.userId);

  useEffect(() => {
    supabase.rpc("gerar_lembretes").then(() => qc.invalidateQueries({ queryKey: ["notificacoes"] }));
  }, [qc]);

  if (isLoading) return <p className="text-muted-foreground">A carregar…</p>;
  if (!ficha) return <Vazio>A sua conta ainda não está associada a uma ficha de aluno. Contacte a secretaria.</Vazio>;

  const agora = Date.now();
  const agendadas = aulas
    .filter((a) => (a.estado === "pendente" || a.estado === "aceite") && inicioAula(a.data, a.hora).getTime() >= agora)
    .sort((a, b) => inicioAula(a.data, a.hora).getTime() - inicioAula(b.data, b.hora).getTime());
  const proxima = agendadas.find((a) => a.estado === "aceite") ?? agendadas[0];
  const historico = aulas.filter((a) => !agendadas.includes(a)).slice(0, 5);
  const contagens = prog ?? { teoricasRealizadas: 0, praticasRealizadas: 0, teoricasNecessarias: 0, praticasNecessarias: 0 };
  const p = calcularProgresso(contagens);
  const instrutor = instrutores.find((i) => i.id === ficha.instrutor_id)?.nome;
  const primeiroNome = (ficha.nome_completo || conta.nome).split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="bg-foreground text-background p-6 sm:p-8">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary-foreground/60">Bem-vindo(a)</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tighter mt-2">Olá, {primeiroNome}.</h1>
        <p className="text-background/70 text-sm mt-2">Aqui acompanha a sua formação na Escola de Condução Bastos.</p>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 text-sm">
          {[
            ["Nome", ficha.nome_completo],
            ["Categoria", ficha.categoria],
            ["N.º de aluno", ficha.numero_processo ?? "Por atribuir"],
            ["Instrutor", instrutor ?? "Por atribuir"],
          ].map(([l, v]) => (
            <div key={l} className="min-w-0">
              <dt className="font-mono text-[10px] uppercase tracking-widest text-background/50">{l}</dt>
              <dd className="font-bold truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Teóricas realizadas" valor={contagens.teoricasRealizadas} icon={BookOpen} nota={`de ${contagens.teoricasNecessarias}`} />
        <Stat label="Práticas realizadas" valor={contagens.praticasRealizadas} icon={Car} nota={`de ${contagens.praticasNecessarias}`} />
        <Stat label="Aulas em falta" valor={p.emFalta} icon={Hourglass} nota={`${p.teoricasEmFalta} teóricas · ${p.praticasEmFalta} práticas`} />
        <Stat label="Aulas agendadas" valor={agendadas.length} icon={CalendarClock} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao titulo="Próxima aula">
          {proxima ? (
            <div>
              <div className="text-2xl font-extrabold tracking-tighter capitalize">{formatDataISO(proxima.data)} · {hm(proxima.hora)}</div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="text-sm text-muted-foreground">Aula {TIPO_AULA[proxima.tipo].toLowerCase()}</span>
                <EstadoBadge estado={proxima.estado} />
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground mb-4">Não tem aulas agendadas.</p>
              <Link to="/aluno/marcar" className={btnPrimario}>Marcar aula</Link>
            </div>
          )}
        </Cartao>

        <Cartao titulo="Progresso da formação" acao={<span className="text-2xl font-extrabold tracking-tighter text-primary">{p.percentagem}%</span>}>
          <div className="space-y-4">
            <Barra label="Formação completa" valor={p.percentagem} max={100} />
            <Barra label="Aulas teóricas" valor={contagens.teoricasRealizadas} max={contagens.teoricasNecessarias} />
            <Barra label="Aulas práticas" valor={contagens.praticasRealizadas} max={contagens.praticasNecessarias} />
          </div>
        </Cartao>

        <Cartao titulo="Aulas agendadas" acao={<Link to="/aluno/aulas" className="text-xs text-primary underline">Ver todas</Link>}>
          {agendadas.length === 0 ? <Vazio>Sem aulas agendadas.</Vazio> : (
            <ul className="divide-y divide-border">
              {agendadas.slice(0, 5).map((a) => (
                <li key={a.id} className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <span className="min-w-0 truncate capitalize"><span className="font-bold">{TIPO_AULA[a.tipo]}</span> · {formatDataISO(a.data)} · {hm(a.hora)}</span>
                  <EstadoBadge estado={a.estado} />
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Exames">
          <ul className="divide-y divide-border">
            {(["teorico", "pratico"] as const).map((t) => {
              const e = exames.find((x) => x.tipo === t);
              return (
                <li key={t} className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <span className="min-w-0"><span className="font-bold">{TIPO_EXAME[t]}</span>{e?.data && <span className="text-muted-foreground capitalize"> · {formatDataISO(e.data)}</span>}</span>
                  <ExameBadge estado={e?.estado ?? "por_marcar"} />
                </li>
              );
            })}
          </ul>
        </Cartao>

        <Cartao titulo="Histórico de aulas" acao={<Link to="/aluno/aulas" className="text-xs text-primary underline">Ver todas</Link>}>
          {historico.length === 0 ? <Vazio>Ainda não tem histórico.</Vazio> : (
            <ul className="divide-y divide-border">
              {historico.map((a) => (
                <li key={a.id} className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-sm">
                  <span className="min-w-0 truncate capitalize"><span className="font-bold">{TIPO_AULA[a.tipo]}</span> · {formatDataISO(a.data)} · {hm(a.hora)}</span>
                  <EstadoBadge estado={a.estado} />
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Avisos e notificações" acao={<Link to="/aluno/notificacoes" className="text-xs text-primary underline">Ver todas</Link>}>
          {avisos.length + notifs.length === 0 ? <Vazio>Sem avisos nem notificações.</Vazio> : (
            <ul className="divide-y divide-border">
              {[...avisos.slice(0, 2).map((a) => ({ ...a, aviso: true })), ...notifs.slice(0, 3).map((n) => ({ ...n, aviso: false }))].map((n) => (
                <li key={n.id} className="py-2.5">
                  <div className="text-sm font-bold">{n.aviso && <span className={`${rotulo} text-primary mr-2`}>Aviso</span>}{n.titulo}</div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{n.mensagem}</p>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{formatDataHora(n.created_at)}</div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </div>
  );
}
