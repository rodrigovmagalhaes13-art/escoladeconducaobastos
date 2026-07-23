import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { PRATICA_HORAS, proximasDatasPraticas, toISODate, formatDatePT } from "@/lib/booking";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/pratica")({
  head: () => ({ meta: [{ title: "Aula Prática — Bastos" }] }),
  component: MarcarPratica,
});

type Aluno = { id: string; nome_completo: string; nif: string };
type Instrutor = { id: string; nome: string };

function MarcarPratica() {
  const navigate = useNavigate();
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [instrutores, setInstrutores] = useState<Instrutor[]>([]);
  const [instrutorId, setInstrutorId] = useState<string>("");
  const [data, setData] = useState<string>("");
  const [hora, setHora] = useState<string>("");
  const [ocupadas, setOcupadas] = useState<Set<string>>(new Set());
  const [aceite, setAceite] = useState(false);
  const [loading, setLoading] = useState(false);

  const datas = useMemo(() => proximasDatasPraticas(30), []);

  useEffect(() => {
    const raw = sessionStorage.getItem("aluno");
    if (!raw) { navigate({ to: "/marcar" }); return; }
    setAluno(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("instrutores").select("id, nome").eq("estado", "ativo").order("nome");
      setInstrutores(data ?? []);
    })();
  }, []);

  useEffect(() => {
    if (!instrutorId || !data) { setOcupadas(new Set()); return; }
    (async () => {
      const { data: aulas } = await supabase.from("aulas")
        .select("hora")
        .eq("tipo", "pratica").eq("instrutor_id", instrutorId).eq("data", data)
        .in("estado", ["pendente", "aceite"]);
      setOcupadas(new Set((aulas ?? []).map((a) => a.hora.slice(0, 5))));
    })();
  }, [instrutorId, data]);

  async function submeter() {
    if (!aluno || !instrutorId || !data || !hora) { toast.error("Preencha todos os campos."); return; }
    if (!aceite) { toast.error("Deve aceitar o aviso antes de continuar."); return; }
    setLoading(true);
    const { data: dup } = await supabase.from("aulas")
      .select("id").eq("aluno_id", aluno.id).eq("tipo", "pratica").eq("data", data).eq("hora", hora);
    if (dup && dup.length > 0) { setLoading(false); toast.error("Já tem um pedido para este horário."); return; }
    const { error } = await supabase.from("aulas").insert({
      aluno_id: aluno.id, instrutor_id: instrutorId, tipo: "pratica",
      data, hora, estado: "pendente",
    });
    setLoading(false);
    if (error) { toast.error("Erro ao enviar pedido."); return; }
    toast.success("O pedido foi enviado ao instrutor. Aguarde confirmação.");
    sessionStorage.removeItem("aluno");
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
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
              <select value={data} onChange={(e) => { setData(e.target.value); setHora(""); }}
                className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary capitalize">
                <option value="">Selecione…</option>
                {datas.map((d) => <option key={toISODate(d)} value={toISODate(d)}>{formatDatePT(d)}</option>)}
              </select>
            </Field>

            <Field label="Hora">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {PRATICA_HORAS.map((h) => {
                  const disabled = !instrutorId || !data || ocupadas.has(h);
                  return (
                    <button key={h} type="button" disabled={disabled}
                      onClick={() => setHora(h)}
                      className={`py-3 border font-mono text-sm transition-all ${
                        hora === h ? "border-primary bg-primary/5" :
                        disabled ? "border-border text-muted-foreground line-through cursor-not-allowed" :
                        "border-border hover:border-foreground/30"
                      }`}>{h}</button>
                  );
                })}
              </div>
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
