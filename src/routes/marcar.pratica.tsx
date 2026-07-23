import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { Calendar } from "@/components/ui/calendar";
import { PRATICA_HORAS, toISODate, formatDatePT } from "@/lib/booking";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/pratica")({
  head: () => ({ meta: [{ title: "Aula Prática — Bastos" }] }),
  component: MarcarPratica,
});

type Aluno = { id: string; nome_completo: string; nif: string };
type Instrutor = { id: string; nome: string };

const MIN_MS = 48 * 60 * 60 * 1000;

function MarcarPratica() {
  const navigate = useNavigate();
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [instrutores, setInstrutores] = useState<Instrutor[]>([]);
  const [instrutorId, setInstrutorId] = useState<string>("");
  const [data, setData] = useState<Date | undefined>();
  const [hora, setHora] = useState<string>("");
  const [ocupadas, setOcupadas] = useState<Set<string>>(new Set());
  const [aceite, setAceite] = useState(false);
  const [loading, setLoading] = useState(false);

  const minDate = useMemo(() => new Date(Date.now() + MIN_MS), []);

  useEffect(() => {
    const raw = sessionStorage.getItem("aluno");
    if (!raw) { navigate({ to: "/marcar" }); return; }
    setAluno(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("listar_instrutores_publico");
      setInstrutores((data ?? []) as Instrutor[]);
    })();
  }, []);

  useEffect(() => {
    if (!instrutorId || !data) { setOcupadas(new Set()); return; }
    (async () => {
      const { data: horas } = await supabase.rpc("horas_ocupadas_pratica", {
        _instrutor_id: instrutorId, _data: toISODate(data),
      });
      setOcupadas(new Set((horas ?? []).map((h: { hora: string }) => h.hora.slice(0, 5))));
    })();
  }, [instrutorId, data]);

  function horaDisponivel(h: string): boolean {
    if (!data) return false;
    const [hh, mm] = h.split(":").map(Number);
    const start = new Date(data);
    start.setHours(hh, mm, 0, 0);
    return start.getTime() - Date.now() >= MIN_MS;
  }

  async function submeter() {
    if (!aluno || !instrutorId || !data || !hora) { toast.error("Preencha todos os campos."); return; }
    if (!aceite) { toast.error("Deve aceitar o aviso antes de continuar."); return; }
    if (!horaDisponivel(hora)) {
      toast.error("Só pode marcar aulas com pelo menos 48 horas de antecedência.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.rpc("criar_aula_pratica", {
      _aluno_id: aluno.id, _nif: aluno.nif,
      _instrutor_id: instrutorId, _data: toISODate(data), _hora: hora,
    });
    setLoading(false);
    if (error) { toast.error(error.message || "Erro ao enviar pedido."); return; }
    toast.success("O pedido foi enviado ao instrutor. Aguarde confirmação.");
    sessionStorage.removeItem("aluno");
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-3xl mx-auto">
          <Link to="/marcar" className="font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Alterar tipo</Link>
          <h1 className="text-5xl font-extrabold tracking-tighter mt-6 mb-2">Aula Prática</h1>
          {aluno && <p className="text-muted-foreground mb-10">Aluno: <span className="font-bold text-foreground">{aluno.nome_completo}</span></p>}

          <div className="space-y-6">
            <Field label="Instrutor">
              <select value={instrutorId} onChange={(e) => { setInstrutorId(e.target.value); setHora(""); }}
                className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary">
                <option value="">Selecione…</option>
                {instrutores.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
              </select>
            </Field>

            <Field label="Data">
              <div className="border border-border p-4 inline-block">
                <Calendar
                  mode="single"
                  selected={data}
                  onSelect={(d) => { setData(d); setHora(""); }}
                  disabled={(d) => {
                    if (d.getDay() === 0) return true;
                    if (d.getTime() < minDate.getTime() - 24 * 60 * 60 * 1000) return true;
                    return false;
                  }}
                  className="pointer-events-auto"
                />
              </div>
              {data && (
                <p className="mt-2 text-sm text-muted-foreground capitalize">{formatDatePT(data)}</p>
              )}
            </Field>

            <Field label="Hora">
              {(!instrutorId || !data) ? (
                <p className="text-sm text-muted-foreground font-mono">
                  {!instrutorId ? "Selecione primeiro um instrutor." : "Selecione uma data."}
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PRATICA_HORAS.map((h) => {
                    const isDisp = horaDisponivel(h);
                    const isOcupada = ocupadas.has(h);
                    const disabled = isOcupada || !isDisp;
                    return (
                      <button key={h} type="button" disabled={disabled}
                        onClick={() => setHora(h)}
                        title={isOcupada ? "Horário ocupado" : !isDisp ? "Menos de 48h de antecedência" : ""}
                        className={`py-3 border font-mono text-sm transition-all ${
                          hora === h ? "border-primary bg-primary/5" :
                          disabled ? "border-border text-muted-foreground line-through cursor-not-allowed" :
                          "border-border hover:border-foreground/30"
                        }`}>{h}</button>
                    );
                  })}
                </div>
              )}
            </Field>

            <label className="flex items-start gap-3 p-4 border border-border bg-secondary text-sm cursor-pointer">
              <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1" />
              <span>A marcação da aula prática constitui apenas um pedido de agendamento. A aula apenas ficará confirmada após aprovação do instrutor escolhido. Caso seja recusada deverá selecionar outro horário.</span>
            </label>

            <button onClick={submeter} disabled={loading}
              className="w-full py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 disabled:opacity-50">
              {loading ? "A enviar..." : "Enviar Pedido"}
            </button>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">{label}</label>
      {children}
    </div>
  );
}
