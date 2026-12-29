import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { pt } from "react-day-picker/locale";
import { supabase } from "@/integrations/supabase/client";
import { Calendar } from "@/components/ui/calendar";
import { useFicha, useInstrutoresNomes } from "@/hooks/use-dados";
import { ANTECEDENCIA_MARCACAO_HORAS, formatDatePT, getInstrutorAtribuido, hm, podeMarcar, toISODate } from "@/lib/booking";
import type { AulaEstado } from "@/lib/estados";
import { Campo, Cartao, EstadoBadge, Titulo, Vazio, btnPrimario, btnSecundario, inputCls, rotulo } from "@/components/ui-bastos";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/aluno/marcar")({
  component: Marcar,
});

type Tipo = "teorica" | "pratica";
type Feito = { tipo: Tipo; data: Date; hora: string; estado: AulaEstado };

const limiteMinimo = () => {
  const d = new Date(Date.now() + ANTECEDENCIA_MARCACAO_HORAS * 3600_000);
  d.setHours(0, 0, 0, 0);
  return d;
};

function Marcar() {
  const { conta } = Route.useRouteContext();
  const { data: ficha, isLoading } = useFicha(conta.userId);
  const [tipo, setTipo] = useState<Tipo>("teorica");
  const [feito, setFeito] = useState<Feito | null>(null);

  if (isLoading) return <p className="text-muted-foreground">A carregar…</p>;
  if (!ficha) return <Vazio>A sua conta ainda não está associada a uma ficha de aluno. Contacte a secretaria.</Vazio>;

  if (feito) {
    return (
      <Cartao className="max-w-xl mx-auto text-center">
        <CheckCircle2 className="size-10 text-success mx-auto mb-4" aria-hidden />
        <h1 className="text-3xl font-extrabold tracking-tighter mb-2">{feito.tipo === "teorica" ? "Aula teórica marcada" : "Pedido enviado"}</h1>
        <p className="capitalize font-bold">{formatDatePT(feito.data)} · {feito.hora}</p>
        <div className="my-4"><EstadoBadge estado={feito.estado} /></div>
        <p className="text-sm text-muted-foreground mb-6">
          {feito.tipo === "teorica"
            ? "A sua presença está confirmada."
            : "A aula está pendente de aprovação. O instrutor pode aceitar ou recusar o pedido e será notificado da decisão."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className={btnSecundario} onClick={() => setFeito(null)}>Marcar outra aula</button>
          <Link to="/aluno/aulas" className={btnPrimario}>Ver as minhas aulas</Link>
        </div>
      </Cartao>
    );
  }

  return (
    <div>
      <Titulo titulo="Marcar aula" sub={`As marcações exigem ${ANTECEDENCIA_MARCACAO_HORAS} horas de antecedência.`} />
      <div role="tablist" className="grid grid-cols-2 border border-border bg-background mb-6 max-w-md">
        {(["teorica", "pratica"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tipo === t} onClick={() => setTipo(t)}
            className={`py-3 text-xs font-bold uppercase tracking-widest ${tipo === t ? "bg-foreground text-background" : "hover:bg-secondary"}`}>
            Aula {t === "teorica" ? "teórica" : "prática"}
          </button>
        ))}
      </div>
      {tipo === "teorica"
        ? <Teorica onFeito={setFeito} />
        : <Pratica instrutorId={ficha.instrutor_id} podeEscolher={ficha.pode_escolher_instrutor} onFeito={setFeito} />}
    </div>
  );
}

function Teorica({ onFeito }: { onFeito: (f: Feito) => void }) {
  const qc = useQueryClient();
  const [data, setData] = useState<Date | undefined>();
  const [hora, setHora] = useState("");
  const [loading, setLoading] = useState(false);
  const minimo = useMemo(limiteMinimo, []);

  const { data: horarios = [] } = useQuery({
    queryKey: ["horarios-teoricos"],
    queryFn: async () => (await supabase.from("horarios_teoricos").select("id, etiqueta, dia_semana, hora_inicio, hora_fim, capacidade").eq("ativo", true).order("hora_inicio")).data ?? [],
  });
  const { data: ocupacao = {} } = useQuery({
    queryKey: ["ocupacao-teorica"],
    queryFn: async () => {
      const { data: linhas } = await supabase.rpc("contar_teorica");
      const mapa: Record<string, number> = {};
      for (const l of linhas ?? []) mapa[`${l.data}_${hm(l.hora)}`] = Number(l.ocupacao);
      return mapa;
    },
  });

  const dias = useMemo(() => new Set(horarios.map((h) => h.dia_semana)), [horarios]);
  const sessoes = data ? horarios.filter((h) => h.dia_semana === data.getDay()) : [];

  async function confirmar() {
    if (!data || !hora) return;
    setLoading(true);
    const { error } = await supabase.rpc("marcar_aula_teorica", { _data: toISODate(data), _hora: hora });
    setLoading(false);
    if (error) { toast.error(error.message || "Não foi possível marcar a aula."); return; }
    await Promise.all([qc.invalidateQueries({ queryKey: ["aulas"] }), qc.invalidateQueries({ queryKey: ["ocupacao-teorica"] })]);
    toast.success("Aula teórica marcada.");
    onFeito({ tipo: "teorica", data, hora, estado: "aceite" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)] items-start">
      <Cartao titulo="1. Escolha o dia">
        <Calendar mode="single" locale={pt} selected={data} onSelect={(d) => { setData(d); setHora(""); }}
          disabled={(d) => d < minimo || !dias.has(d.getDay())} />
      </Cartao>
      <Cartao titulo="2. Escolha a sessão">
        {!data ? <Vazio>Selecione um dia no calendário.</Vazio> : (
          <>
            <p className="font-bold capitalize mb-3">{formatDatePT(data)}</p>
            <div className="grid sm:grid-cols-2 gap-2 mb-5">
              {sessoes.map((s) => {
                const inicio = hm(s.hora_inicio);
                const vagas = s.capacidade - (ocupacao[`${toISODate(data)}_${inicio}`] ?? 0);
                const cedo = !podeMarcar(toISODate(data), inicio);
                const bloqueada = vagas <= 0 || cedo;
                return (
                  <button key={s.id} type="button" disabled={bloqueada} onClick={() => setHora(inicio)} aria-pressed={hora === inicio}
                    className={`p-4 border text-left text-sm ${bloqueada ? "border-border bg-muted text-muted-foreground cursor-not-allowed" : hora === inicio ? "border-primary bg-primary/5" : "border-border hover:border-foreground/40"}`}>
                    <div className="font-bold">{s.etiqueta} · {inicio}–{hm(s.hora_fim)}</div>
                    <div className={`${rotulo} mt-1`}>{vagas <= 0 ? "Completo" : cedo ? `Menos de ${ANTECEDENCIA_MARCACAO_HORAS}h` : `${vagas} vagas`}</div>
                  </button>
                );
              })}
            </div>
            <p className="flex items-start gap-2 text-sm text-muted-foreground mb-4"><Info className="size-4 mt-0.5 shrink-0" aria-hidden />As aulas teóricas ficam confirmadas automaticamente enquanto existirem vagas.</p>
            <button type="button" className={`${btnPrimario} w-full !py-4`} disabled={!hora || loading} onClick={confirmar}>{loading ? "A confirmar…" : "Confirmar marcação"}</button>
          </>
        )}
      </Cartao>
    </div>
  );
}

function Pratica({ instrutorId, podeEscolher, onFeito }: { instrutorId: string | null; podeEscolher: boolean; onFeito: (f: Feito) => void }) {
  const qc = useQueryClient();
  const { data: instrutores = [] } = useInstrutoresNomes();
  const [escolhido, setEscolhido] = useState<string>(instrutorId ?? "");
  const [data, setData] = useState<Date | undefined>();
  const [hora, setHora] = useState("");
  const [loading, setLoading] = useState(false);
  const minimo = useMemo(limiteMinimo, []);

  const atribuido = getInstrutorAtribuido({ instrutor_id: instrutorId, instrutor_nome: instrutores.find((i) => i.id === instrutorId)?.nome ?? null });
  const ativo = podeEscolher ? escolhido : (atribuido?.id ?? "");

  const { data: dias } = useQuery({
    queryKey: ["dias-instrutor", ativo],
    enabled: !!ativo,
    queryFn: async () => new Set(((await supabase.from("instrutor_disponibilidade").select("dia_semana").eq("instrutor_id", ativo)).data ?? []).map((d) => d.dia_semana)),
  });
  const iso = data ? toISODate(data) : "";
  const { data: horas = [], isLoading: aCarregarHoras } = useQuery({
    queryKey: ["horas-pratica", ativo, iso],
    enabled: !!ativo && !!iso,
    queryFn: async () => (await supabase.rpc("horas_pratica", { _instrutor_id: ativo, _data: iso })).data ?? [],
  });

  async function enviar() {
    if (!data || !hora || !ativo) return;
    setLoading(true);
    const { error } = await supabase.rpc("marcar_aula_pratica", { _data: iso, _hora: hora, _instrutor_id: ativo });
    setLoading(false);
    if (error) { toast.error(error.message || "Não foi possível enviar o pedido."); return; }
    await Promise.all([qc.invalidateQueries({ queryKey: ["aulas"] }), qc.invalidateQueries({ queryKey: ["horas-pratica"] })]);
    toast.success("Pedido enviado ao instrutor.");
    onFeito({ tipo: "pratica", data, hora, estado: "pendente" });
  }

  if (!ativo && !podeEscolher) {
    return (
      <div role="alert" className="border border-destructive bg-destructive/5 p-5 max-w-xl">
        <div className="font-bold">Ainda não tem um instrutor atribuído.</div>
        <p className="text-sm text-muted-foreground mt-1">Contacte a escola para fazer a atribuição antes de marcar uma aula prática.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)] items-start">
      <div className="space-y-6">
        <Cartao titulo="1. Instrutor">
          {podeEscolher ? (
            <Campo label="Instrutor" nota="A secretaria autorizou-o a escolher outro instrutor.">
              <select value={escolhido} onChange={(e) => { setEscolhido(e.target.value); setData(undefined); setHora(""); }} className={inputCls}>
                <option value="">— Escolha —</option>
                {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}{i.id === instrutorId ? " (atribuído)" : ""}</option>)}
              </select>
            </Campo>
          ) : (
            <div>
              <div className="font-bold">{atribuido?.nome}</div>
              <p className="text-sm text-muted-foreground mt-1">Instrutor atribuído pela escola.</p>
            </div>
          )}
        </Cartao>
        <Cartao titulo="2. Escolha o dia">
          <Calendar mode="single" locale={pt} selected={data} onSelect={(d) => { setData(d); setHora(""); }}
            disabled={(d) => !ativo || d < minimo || !(dias?.has(d.getDay()) ?? false)} />
        </Cartao>
      </div>
      <Cartao titulo="3. Escolha a hora">
        {!data ? <Vazio>Selecione um dia no calendário.</Vazio> : (
          <>
            <p className="font-bold capitalize mb-3">{formatDatePT(data)}</p>
            {aCarregarHoras ? <p className="text-sm text-muted-foreground">A carregar horários…</p> : horas.length === 0 ? <Vazio>O instrutor não tem horários neste dia.</Vazio> : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-5">
                {horas.map((h) => {
                  const valor = hm(h.hora);
                  const bloqueada = h.ocupada || !podeMarcar(iso, valor);
                  return (
                    <button key={valor} type="button" disabled={bloqueada} onClick={() => setHora(valor)} aria-pressed={hora === valor}
                      title={h.ocupada ? "Horário ocupado" : bloqueada ? `Menos de ${ANTECEDENCIA_MARCACAO_HORAS}h de antecedência` : undefined}
                      className={`py-3 border font-mono text-sm ${bloqueada ? "border-border bg-muted text-muted-foreground line-through cursor-not-allowed" : hora === valor ? "border-primary bg-primary/5" : "border-border hover:border-foreground/40"}`}>
                      {valor}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="flex items-start gap-2 text-sm text-muted-foreground mb-4"><Info className="size-4 mt-0.5 shrink-0" aria-hidden />Depois de enviar, a aula fica «Pendente de aprovação». O instrutor pode aceitar ou recusar o pedido.</p>
            <button type="button" className={`${btnPrimario} w-full !py-4`} disabled={!hora || loading} onClick={enviar}>{loading ? "A enviar…" : "Enviar pedido"}</button>
          </>
        )}
      </Cartao>
    </div>
  );
}
