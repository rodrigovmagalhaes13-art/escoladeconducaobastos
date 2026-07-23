import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { TEORICA_RULES, TEORICA_CAPACIDADE, proximasDatasTeoricas, toISODate, formatDatePT, type TeoricaSlotRule } from "@/lib/booking";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/teorica")({
  head: () => ({ meta: [{ title: "Aula Teórica — Bastos" }] }),
  component: MarcarTeorica,
});

type Aluno = { id: string; nome_completo: string; nif: string };

function MarcarTeorica() {
  const navigate = useNavigate();
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [ocupacoes, setOcupacoes] = useState<Record<string, number>>({});
  const [selecionado, setSelecionado] = useState<{ rule: TeoricaSlotRule; date: Date } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("aluno");
    if (!raw) { navigate({ to: "/marcar" }); return; }
    setAluno(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("aulas")
        .select("data, hora, estado")
        .eq("tipo", "teorica")
        .in("estado", ["pendente", "aceite", "concluida"]);
      const map: Record<string, number> = {};
      (data ?? []).forEach((a) => {
        const k = `${a.data}_${a.hora.slice(0, 5)}`;
        map[k] = (map[k] ?? 0) + 1;
      });
      setOcupacoes(map);
    })();
  }, []);

  const slots = useMemo(() => {
    return TEORICA_RULES.flatMap((rule) =>
      proximasDatasTeoricas(rule, 21).map((date) => {
        const key = `${toISODate(date)}_${rule.start}`;
        const ocup = ocupacoes[key] ?? 0;
        return { rule, date, ocup, cheio: ocup >= TEORICA_CAPACIDADE };
      })
    ).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [ocupacoes]);

  async function confirmar() {
    if (!aluno || !selecionado) return;
    setLoading(true);
    // Duplicado?
    const { data: dup } = await supabase.from("aulas")
      .select("id").eq("aluno_id", aluno.id).eq("tipo", "teorica")
      .eq("data", toISODate(selecionado.date)).eq("hora", selecionado.rule.start);
    if (dup && dup.length > 0) {
      setLoading(false); toast.error("Já tem esta aula marcada."); return;
    }
    const { error } = await supabase.from("aulas").insert({
      aluno_id: aluno.id, tipo: "teorica",
      data: toISODate(selecionado.date), hora: selecionado.rule.start,
      estado: "aceite",
    });
    setLoading(false);
    if (error) { toast.error("Erro ao marcar. Tente novamente."); return; }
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

          <div className="space-y-8">
            {TEORICA_RULES.map((rule) => {
              const items = slots.filter((s) => s.rule.period === rule.period);
              return (
                <div key={rule.period}>
                  <h3 className="font-mono text-xs uppercase tracking-widest text-primary mb-4">{rule.label}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {items.length === 0 && <p className="text-sm text-muted-foreground col-span-full">Sem datas disponíveis.</p>}
                    {items.map((s) => {
                      const active = selecionado?.rule.period === s.rule.period && selecionado.date.getTime() === s.date.getTime();
                      return (
                        <button
                          key={`${s.rule.period}-${toISODate(s.date)}`}
                          disabled={s.cheio}
                          onClick={() => setSelecionado({ rule: s.rule, date: s.date })}
                          className={`p-4 border text-left text-sm transition-all ${
                            s.cheio ? "border-border bg-muted text-muted-foreground line-through cursor-not-allowed" :
                            active ? "border-primary bg-primary/5" : "border-border hover:border-foreground/30"
                          }`}
                        >
                          <div className="font-bold capitalize">{formatDatePT(s.date)}</div>
                          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                            {s.rule.start} — {s.rule.end} · {s.cheio ? "Completo" : `${TEORICA_CAPACIDADE - s.ocup} vagas`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={confirmar} disabled={!selecionado || loading}
            className="w-full mt-10 py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 transition-all disabled:opacity-40"
          >
            {loading ? "A confirmar..." : "Confirmar Marcação"}
          </button>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
