import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Clock, Inbox, UserRound, Users } from "lucide-react";
import { pt } from "react-day-picker/locale";
import { supabase } from "@/integrations/supabase/client";
import { AreaShell, type NavItem } from "@/components/area-shell";
import { Calendar } from "@/components/ui/calendar";
import { DisponibilidadeEditor } from "@/components/disponibilidade-editor";
import { Notificacoes } from "@/components/notificacoes";
import { Perfil } from "@/components/perfil";
import { useExames, useNotificacoes } from "@/hooks/use-dados";
import { destinoPorPapel } from "@/lib/papeis";
import { formatDataHora, formatDataISO, formatDatePT, hm, inicioAula, toISODate } from "@/lib/booking";
import { TIPO_EXAME, type AulaEstado } from "@/lib/estados";
import { Barra, Cartao, EstadoBadge, ExameBadge, Modal, Titulo, Vazio, btnMini, btnPerigo, btnPrimario, btnSecundario, btnSucesso, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/instrutor")({
  head: () => ({ meta: [{ title: "Área do Instrutor — Escola de Condução Bastos" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: ({ context }) => {
    if (context.conta.papel !== "instrutor") throw redirect({ to: destinoPorPapel(context.conta.papel) });
  },
  component: InstrutorArea,
});

type Seccao = "agenda" | "pedidos" | "alunos" | "disponibilidade" | "notificacoes" | "perfil";
type Aula = { id: string; data: string; hora: string; estado: AulaEstado; observacoes: string | null; aluno_id: string; aluno_nome: string; aluno_categoria: string };
type AlunoResumo = { id: string; nome_completo: string; categoria: string; numero_processo: string | null; telefone: string | null; email: string | null; teoricas_realizadas: number; praticas_realizadas: number; teoricas_necessarias: number; praticas_necessarias: number };

function InstrutorArea() {
  const { conta } = Route.useRouteContext();
  const qc = useQueryClient();
  const [seccao, setSeccao] = useState<Seccao>("pedidos");

  const { data: instrutorId } = useQuery({
    queryKey: ["meu-instrutor", conta.userId],
    queryFn: async () => (await supabase.from("instrutores").select("id").eq("user_id", conta.userId).maybeSingle()).data?.id ?? null,
  });
  const { data: aulas = [], isLoading } = useQuery({
    queryKey: ["instrutor-aulas"],
    queryFn: async () => ((await supabase.rpc("instrutor_aulas")).data ?? []) as Aula[],
    refetchInterval: 60_000,
  });
  const { data: alunos = [] } = useQuery({
    queryKey: ["instrutor-alunos"],
    queryFn: async () => ((await supabase.rpc("instrutor_alunos")).data ?? []) as AlunoResumo[],
  });
  const { data: notifs = [] } = useNotificacoes(conta.userId);

  const pendentes = aulas.filter((a) => a.estado === "pendente");
  const items: NavItem[] = [
    { key: "agenda", label: "Agenda", icon: CalendarDays },
    { key: "pedidos", label: "Pedidos de aulas", icon: Inbox, badge: pendentes.length },
    { key: "alunos", label: "Os meus alunos", icon: Users },
    { key: "disponibilidade", label: "Disponibilidade", icon: Clock },
    { key: "notificacoes", label: "Notificações", icon: Bell, badge: notifs.filter((n) => !n.lida).length },
    { key: "perfil", label: "O meu perfil", icon: UserRound },
  ];

  async function atualizar(id: string, estado: AulaEstado | null, observacoes?: string) {
    const args: { _aula_id: string; _estado?: AulaEstado; _observacoes?: string } = { _aula_id: id };
    if (estado) args._estado = estado;
    if (observacoes !== undefined) args._observacoes = observacoes;
    const { error } = await supabase.rpc("instrutor_atualizar_aula", args);
    if (error) { toast.error(error.message || "Não foi possível atualizar a aula."); return false; }
    toast.success("Aula atualizada.");
    await Promise.all([qc.invalidateQueries({ queryKey: ["instrutor-aulas"] }), qc.invalidateQueries({ queryKey: ["instrutor-alunos"] })]);
    return true;
  }

  return (
    <AreaShell classico area="Área do Instrutor" titulo="A minha agenda" subtitulo="Pedidos e aulas práticas atribuídas a si." nome={conta.nome} email={conta.email} items={items} active={seccao} onSelect={(k) => setSeccao(k as Seccao)}>
      {!instrutorId && instrutorId !== undefined && <Vazio>A sua conta não está associada a um instrutor. Contacte a administração.</Vazio>}
      {seccao === "agenda" && (isLoading ? <p className="text-muted-foreground">A carregar…</p> : <Agenda aulas={aulas} onAtualizar={atualizar} />)}
      {seccao === "pedidos" && (
        <PedidosClassicos aulas={aulas} loading={isLoading} onAtualizar={atualizar} />
      )}
      {seccao === "alunos" && <Alunos alunos={alunos} instrutorId={instrutorId ?? null} userId={conta.userId} />}
      {seccao === "disponibilidade" && (
        <div>
          <Titulo titulo="Disponibilidade" sub="Assinale as horas em que aceita pedidos de aulas práticas. Os alunos só veem estes horários." />
          <Cartao>{instrutorId ? <DisponibilidadeEditor instrutorId={instrutorId} /> : <Vazio>Sem instrutor associado.</Vazio>}</Cartao>
        </div>
      )}
      {seccao === "notificacoes" && <Notificacoes userId={conta.userId} />}
      {seccao === "perfil" && <Perfil conta={conta} />}
    </AreaShell>
  );
}

type Atualizar = (id: string, estado: AulaEstado | null, observacoes?: string) => Promise<boolean>;

function PedidosClassicos({ aulas, loading, onAtualizar }: { aulas: Aula[]; loading: boolean; onAtualizar: Atualizar }) {
  const [filtro, setFiltro] = useState<"pendente" | "aceite" | "recusada" | "todos">("pendente");
  const filtradas = aulas.filter((a) => filtro === "todos" || a.estado === filtro);
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Estado das aulas">
        {(["pendente", "aceite", "recusada", "todos"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest border ${filtro === f ? "bg-foreground text-background border-foreground" : "border-border hover:bg-secondary"}`}>
            {f === "todos" ? "Todas" : f === "pendente" ? "Por aceitar" : f === "aceite" ? "Aceites" : "Recusadas"}
          </button>
        ))}
      </div>
      {loading ? <p className="text-muted-foreground">A carregar…</p> : filtradas.length === 0 ? <p className="text-muted-foreground">Nenhuma aula.</p> : (
        <div className="border border-border">
          <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-3 border-b border-border bg-secondary font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <div className="col-span-3">Aluno</div><div className="col-span-1">Categoria</div>
            <div className="col-span-2">Data</div><div className="col-span-1">Hora</div>
            <div className="col-span-1">Estado</div><div className="col-span-4 text-right">Ações</div>
          </div>
          {filtradas.map((a) => <AulaCartao key={a.id} aula={a} onAtualizar={onAtualizar} comData classico />)}
        </div>
      )}
    </div>
  );
}

function AulaCartao({ aula, onAtualizar, comData = false, classico = false }: { aula: Aula; onAtualizar: Atualizar; comData?: boolean; classico?: boolean }) {
  const [notas, setNotas] = useState<string | null>(null);
  const comecou = inicioAula(aula.data, aula.hora).getTime() <= Date.now();
  return (
    <div className={classico ? "bg-background p-4 grid gap-3 md:grid-cols-12 md:gap-4 border-b border-border last:border-0 items-center text-sm" : "bg-background border border-border p-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"}>
      {classico ? <>
        <div className="md:col-span-3 font-medium min-w-0 break-words">{aula.aluno_nome}</div>
        <div className="md:col-span-1 font-mono text-xs">{aula.aluno_categoria}</div>
        <div className="md:col-span-2 font-mono text-xs">{aula.data}</div>
        <div className="md:col-span-1 font-mono text-xs">{hm(aula.hora)}</div>
        <div className="md:col-span-1"><EstadoBadge estado={aula.estado} /></div>
      </> : <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold">{hm(aula.hora)}</span>
          {comData && <span className="text-sm text-muted-foreground capitalize">{formatDataISO(aula.data)}</span>}
          <EstadoBadge estado={aula.estado} />
        </div>
        <div className="font-bold truncate mt-1">{aula.aluno_nome}</div>
        <div className="text-xs text-muted-foreground">Categoria {aula.aluno_categoria}{aula.observacoes && ` · ${aula.observacoes}`}</div>
      </div>}
      <div className={`flex flex-wrap gap-2 sm:justify-end ${classico ? "md:col-span-4" : ""}`}>
        {aula.estado === "pendente" && (
          <>
            <button type="button" className={`${btnSucesso} ${btnMini}`} onClick={() => onAtualizar(aula.id, "aceite")}>Aceitar</button>
            <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => onAtualizar(aula.id, "recusada")}>Recusar</button>
          </>
        )}
        {aula.estado === "aceite" && comecou && (
          <>
            <button type="button" className={`${btnPrimario} ${btnMini}`} onClick={() => onAtualizar(aula.id, "concluida")}>Realizada</button>
            <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => onAtualizar(aula.id, "falta")}>Falta</button>
          </>
        )}
        {aula.estado === "aceite" && !comecou && (
          <button type="button" className={`${btnPerigo} ${btnMini}`} onClick={() => { if (window.confirm("Cancelar esta aula?")) void onAtualizar(aula.id, "cancelada"); }}>Cancelar</button>
        )}
        <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setNotas(aula.observacoes ?? "")}>Observações</button>
      </div>
      {notas !== null && (
        <Modal titulo="Observações da aula" onClose={() => setNotas(null)}>
          <textarea aria-label="Observações da aula" rows={5} value={notas} onChange={(e) => setNotas(e.target.value)} className={inputCls} />
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" className={btnSecundario} onClick={() => setNotas(null)}>Cancelar</button>
            <button type="button" className={btnPrimario} onClick={async () => { if (await onAtualizar(aula.id, null, notas)) setNotas(null); }}>Guardar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Agenda({ aulas, onAtualizar }: { aulas: Aula[]; onAtualizar: Atualizar }) {
  const [vista, setVista] = useState<"dia" | "semana" | "mes">("dia");
  const [ref, setRef] = useState(() => new Date());

  const dias = useMemo(() => {
    if (vista === "dia") return [new Date(ref)];
    if (vista === "semana") {
      const seg = new Date(ref);
      seg.setDate(ref.getDate() - ((ref.getDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, i) => { const d = new Date(seg); d.setDate(seg.getDate() + i); return d; });
    }
    const n = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => new Date(ref.getFullYear(), ref.getMonth(), i + 1));
  }, [vista, ref]);

  const visiveis = (a: Aula) => a.estado !== "recusada" && a.estado !== "cancelada";
  const porDia = (d: Date) => aulas.filter((a) => a.data === toISODate(d) && visiveis(a));
  const comAulas = useMemo(() => [...new Set(aulas.filter(visiveis).map((a) => a.data))].map((d) => new Date(`${d}T00:00:00`)), [aulas]);

  function mover(sentido: number) {
    const d = new Date(ref);
    if (vista === "dia") d.setDate(d.getDate() + sentido);
    else if (vista === "semana") d.setDate(d.getDate() + 7 * sentido);
    else d.setMonth(d.getMonth() + sentido, 1);
    setRef(d);
  }
  const primeiro = dias[0] ?? ref;
  const ultimo = dias[dias.length - 1] ?? ref;
  const titulo = vista === "dia" ? formatDatePT(ref)
    : vista === "semana" ? `${primeiro.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })} – ${ultimo.toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" })}`
    : ref.toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
  const diasComAulas = dias.filter((d) => porDia(d).length > 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div role="tablist" className="grid grid-cols-3 border border-border bg-background">
          {(["dia", "semana", "mes"] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-widest ${vista === v ? "bg-foreground text-background" : "hover:bg-secondary"}`}>
              {v === "dia" ? "Dia" : v === "semana" ? "Semana" : "Mês"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Anterior" className={`${btnSecundario} ${btnMini}`} onClick={() => mover(-1)}><ChevronLeft className="size-4" /></button>
          <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setRef(new Date())}>Hoje</button>
          <button type="button" aria-label="Seguinte" className={`${btnSecundario} ${btnMini}`} onClick={() => mover(1)}><ChevronRight className="size-4" /></button>
        </div>
      </div>
      <h2 className="text-xl font-extrabold tracking-tight capitalize mb-4">{titulo}</h2>

      <div className={vista === "mes" ? "grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)] items-start" : ""}>
        {vista === "mes" && (
          <Cartao>
            <Calendar mode="single" locale={pt} month={ref} onMonthChange={setRef} selected={ref}
              onSelect={(d) => { if (d) { setRef(d); setVista("dia"); } }}
              modifiers={{ comAulas }} modifiersClassNames={{ comAulas: "font-extrabold text-primary underline" }} />
            <p className="text-xs text-muted-foreground mt-2">Os dias sublinhados têm aulas. Clique num dia para o abrir.</p>
          </Cartao>
        )}
        <div className="space-y-5">
          {diasComAulas.length === 0 && <Vazio>Sem aulas neste período.</Vazio>}
          {diasComAulas.map((d) => (
            <div key={d.toISOString()}>
              {vista !== "dia" && <h3 className={`${rotulo} mb-2`}>{formatDatePT(d)}</h3>}
              <div className="space-y-3">{porDia(d).map((a) => <AulaCartao key={a.id} aula={a} onAtualizar={onAtualizar} />)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Alunos({ alunos, instrutorId, userId }: { alunos: AlunoResumo[]; instrutorId: string | null; userId: string }) {
  const [aberto, setAberto] = useState<AlunoResumo | null>(null);
  return (
    <div>
      <Titulo titulo="Os meus alunos" sub={`${alunos.length} ${alunos.length === 1 ? "aluno atribuído" : "alunos atribuídos"}.`} />
      {alunos.length === 0 ? <Vazio>Ainda não tem alunos atribuídos.</Vazio> : (
        <div className="grid gap-4 md:grid-cols-2">
          {alunos.map((a) => (
            <Cartao key={a.id}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-start mb-4">
                <div className="min-w-0">
                  <div className="font-bold truncate">{a.nome_completo}</div>
                  <div className="text-xs text-muted-foreground truncate">Cat. {a.categoria}{a.numero_processo && ` · N.º ${a.numero_processo}`}{a.telefone && ` · ${a.telefone}`}</div>
                </div>
                <button type="button" className={`${btnSecundario} ${btnMini}`} onClick={() => setAberto(a)}>Evolução</button>
              </div>
              <div className="space-y-3">
                <Barra label="Teóricas" valor={a.teoricas_realizadas} max={a.teoricas_necessarias} />
                <Barra label="Práticas" valor={a.praticas_realizadas} max={a.praticas_necessarias} />
              </div>
            </Cartao>
          ))}
        </div>
      )}
      {aberto && <Evolucao aluno={aberto} instrutorId={instrutorId} userId={userId} onClose={() => setAberto(null)} />}
    </div>
  );
}

function Evolucao({ aluno, instrutorId, userId, onClose }: { aluno: AlunoResumo; instrutorId: string | null; userId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const { data: exames = [] } = useExames(aluno.id);
  const { data: obs = [] } = useQuery({
    queryKey: ["observacoes", aluno.id],
    queryFn: async () => (await supabase.from("observacoes_alunos").select("id, texto, created_at, autor_id").eq("aluno_id", aluno.id).order("created_at", { ascending: false })).data ?? [],
  });

  async function adicionar() {
    if (!texto.trim() || !instrutorId) return;
    const { error } = await supabase.from("observacoes_alunos").insert({ aluno_id: aluno.id, instrutor_id: instrutorId, autor_id: userId, texto: texto.trim() });
    if (error) { toast.error("Não foi possível guardar a observação."); return; }
    setTexto("");
    toast.success("Observação registada.");
    await qc.invalidateQueries({ queryKey: ["observacoes", aluno.id] });
  }

  return (
    <Modal titulo={aluno.nome_completo} onClose={onClose} largo>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h4 className={`${rotulo} mb-3`}>Progresso</h4>
          <div className="space-y-3 mb-6">
            <Barra label="Teóricas" valor={aluno.teoricas_realizadas} max={aluno.teoricas_necessarias} />
            <Barra label="Práticas" valor={aluno.praticas_realizadas} max={aluno.praticas_necessarias} />
          </div>
          <h4 className={`${rotulo} mb-3`}>Exames</h4>
          <ul className="divide-y divide-border text-sm">
            {(["teorico", "pratico"] as const).map((t) => {
              const e = exames.find((x) => x.tipo === t);
              return <li key={t} className="py-2 flex items-center justify-between gap-3"><span className="font-bold">{TIPO_EXAME[t]}</span><ExameBadge estado={e?.estado ?? "por_marcar"} /></li>;
            })}
          </ul>
        </div>
        <div>
          <h4 className={`${rotulo} mb-3`}>Observações sobre a aprendizagem</h4>
          <textarea aria-label="Nova observação" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: Boa evolução nas manobras; reforçar rotundas." className={inputCls} />
          <button type="button" className={`${btnPrimario} mt-2`} disabled={!texto.trim()} onClick={adicionar}>Adicionar observação</button>
          <ul className="divide-y divide-border mt-4">
            {obs.length === 0 && <li className="py-3 text-sm text-muted-foreground">Sem observações.</li>}
            {obs.map((o) => (
              <li key={o.id} className="py-3">
                <p className="text-sm whitespace-pre-line">{o.texto}</p>
                <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{formatDataHora(o.created_at)}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
