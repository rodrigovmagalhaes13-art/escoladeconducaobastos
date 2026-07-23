import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { Calendar } from "@/components/ui/calendar";
import { TEORICA_RULES, TEORICA_CAPACIDADE, toISODate, formatDatePT, type TeoricaSlotRule } from "@/lib/booking";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/teorica")({
  head: () => ({ meta: [{ title: "Aula Teórica — Bastos" }] }),
  component: MarcarTeorica,
});

type Aluno = { id: string; nome_completo: string; nif: string };

const MIN_MS = 48 * 60 * 60 * 1000;

function MarcarTeorica() {
  const navigate = useNavigate();
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [ocupacoes, setOcupacoes] = useState<Record<string, number>>({});
  const [data, setData] = useState<Date | undefined>();
  const [rule, setRule] = useState<TeoricaSlotRule | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("aluno");
    if (!raw) { navigate({ to: "/marcar" }); return; }
    setAluno(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("contar_teorica");
      const map: Record<string, number> = {};
      (data ?? []).forEach((a: { data: string; hora: string; ocupacao: number }) => {
        map[`${a.data}_${a.hora.slice(0, 5)}`] = Number(a.ocupacao);
      });
      setOcupacoes(map);
    })();
  }, []);

  const validWeekdays = useMemo(() => {
    const set = new Set<number>();
    TEORICA_RULES.forEach((r) => r.weekdays.forEach((w) => set.add(w)));
    return set;
  }, []);

  const minDate = useMemo(() => new Date(Date.now() + MIN_MS), []);

  const slotsForDate = useMemo(() => {
    if (!data) return [];
    return TEORICA_RULES.filter((r) => r.weekdays.includes(data.getDay())).map((r) => {
      const [h, m] = r.start.split(":").map(Number);
      const start = new Date(data);
      start.setHours(h, m, 0, 0);
      const disponivel = start.getTime() - Date.now() >= MIN_MS;
      const ocup = ocupacoes[`${toISODate(data)}_${r.start}`] ?? 0;
      return { rule: r, ocup, cheio: ocup >= TEORICA_CAPACIDADE, disponivel };
    });
  }, [data, ocupacoes]);

  function handleSelectDate(d: Date | undefined) {
    setRule(null);
    if (!d) { setData(undefined); return; }
    if (d.getTime() < new Date().setHours(0, 0, 0, 0)) return;
    setData(d);
  }

  async function confirmar() {
    if (!aluno || !data || !rule) return;
    const [h, m] = rule.start.split(":").map(Number);
    const start = new Date(data);
    start.setHours(h, m, 0, 0);
    if (start.getTime() - Date.now() < MIN_MS) {
      toast.error("Só pode marcar aulas com pelo menos 48 horas de antecedência.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.rpc("criar_aula_teorica", {
      _aluno_id: aluno.id, _nif: aluno.nif,
      _data: toISODate(data), _hora: rule.start,
    });
    setLoading(false);
    if (error) { toast.error(error.message || "Erro ao marcar. Tente novamente."); return; }
    toast.success("A sua aula teórica foi marcada com sucesso.");
    sessionStorage.removeItem("aluno");
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto">
          <Link to="/marcar" className="font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Alterar tipo</Link>
          <h1 className="text-5xl font-extrabold tracking-tighter mt-6 mb-2">Aula Teórica</h1>
          {aluno && <p className="text-muted-foreground mb-10">Aluno: <span className="font-bold text-foreground">{aluno.nome_completo}</span></p>}

          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Escolha a data</p>
          <div className="border border-border p-4 mb-8 inline-block">
            <Calendar
              mode="single"
              selected={data}
              onSelect={handleSelectDate}
              locale={undefined}
              disabled={(d) => {
                if (d.getTime() < minDate.getTime() - 24 * 60 * 60 * 1000) return true;
                if (!validWeekdays.has(d.getDay())) return true;
                return false;
              }}
              className="pointer-events-auto"
            />
          </div>

          {data && (
            <div className="mb-8">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-3 capitalize">
                {formatDatePT(data)} — Escolha o período
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {slotsForDate.length === 0 && (
                  <p className="text-sm text-muted-foreground col-span-full">Sem sessões nesta data.</p>
                )}
                {slotsForDate.map((s) => {
                  const disabled = s.cheio || !s.disponivel;
                  const active = rule?.period === s.rule.period;
                  return (
                    <button
                      key={s.rule.period}
                      disabled={disabled}
                      onClick={() => {
                        if (!s.disponivel) {
                          toast.error("Só pode marcar aulas com pelo menos 48 horas de antecedência.");
                          return;
                        }
                        setRule(s.rule);
                      }}
                      className={`p-4 border text-left text-sm transition-all ${
                        disabled ? "border-border bg-muted text-muted-foreground line-through cursor-not-allowed" :
                        active ? "border-primary bg-primary/5" : "border-border hover:border-foreground/30"
                      }`}
                    >
                      <div className="font-bold">{s.rule.label}</div>
                      <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                        {s.cheio ? "Completo" : !s.disponivel ? "Menos de 48h" : `${TEORICA_CAPACIDADE - s.ocup} vagas`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            onClick={confirmar} disabled={!data || !rule || loading}
            className="w-full py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 transition-all disabled:opacity-40"
          >
            {loading ? "A confirmar..." : "Confirmar Marcação"}
          </button>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
