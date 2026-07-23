import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { podeCancelar } from "@/lib/booking";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/cancelar")({
  head: () => ({ meta: [{ title: "Cancelar Marcação — Bastos" }] }),
  component: CancelarPage,
});

type Aula = {
  id: string; tipo: string; data: string; hora: string; estado: string;
  instrutor: { nome: string } | null;
};

function CancelarPage() {
  const [nome, setNome] = useState("");
  const [nif, setNif] = useState("");
  const [loading, setLoading] = useState(false);
  const [aulas, setAulas] = useState<Aula[] | null>(null);
  const [alunoId, setAlunoId] = useState<string | null>(null);

  async function procurar() {
    if (!nome.trim() || !/^\d{9}$/.test(nif.trim())) { toast.error("Preencha nome e NIF (9 dígitos)."); return; }
    setLoading(true);
    const { data: aluno } = await supabase.from("alunos")
      .select("id").eq("nif", nif.trim()).ilike("nome_completo", nome.trim()).maybeSingle();
    if (!aluno) { setLoading(false); toast.error("Não encontrámos marcações com esses dados."); return; }
    setAlunoId(aluno.id);
    const hoje = new Date().toISOString().slice(0, 10);
    const { data } = await supabase.from("aulas")
      .select("id, tipo, data, hora, estado, instrutor:instrutores(nome)")
      .eq("aluno_id", aluno.id)
      .in("estado", ["pendente", "aceite"])
      .gte("data", hoje)
      .order("data").order("hora");
    setAulas((data ?? []) as unknown as Aula[]);
    setLoading(false);
  }

  async function cancelar(a: Aula) {
    if (!podeCancelar(a.data, a.hora)) { toast.error("Cancelamento só é permitido até 24h antes."); return; }
    if (!confirm("Confirmar cancelamento desta aula?")) return;
    const { error } = await supabase.from("aulas").update({ estado: "cancelada" }).eq("id", a.id);
    if (error) { toast.error("Erro ao cancelar."); return; }
    toast.success("Marcação cancelada.");
    setAulas((prev) => prev?.filter((x) => x.id !== a.id) ?? null);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <Link to="/marcar" className="font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Voltar</Link>
          <h1 className="text-5xl font-extrabold tracking-tighter mt-6 mb-2">Cancelar Marcação</h1>
          <p className="text-muted-foreground mb-10 text-sm">Cancelamento permitido até 24h antes do início da aula, mesmo antes de o instrutor confirmar.</p>

          {!aulas && (
            <div className="space-y-5">
              <div>
                <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">Nome Completo</label>
                <input value={nome} onChange={(e) => setNome(e.target.value)}
                  className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">NIF</label>
                <input value={nif} onChange={(e) => setNif(e.target.value.replace(/\D/g, "").slice(0, 9))}
                  className="w-full border border-border bg-background px-4 py-3 font-mono focus:outline-none focus:border-primary" />
              </div>
              <button onClick={procurar} disabled={loading}
                className="w-full py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 disabled:opacity-50">
                {loading ? "A procurar..." : "Ver Marcações"}
              </button>
            </div>
          )}

          {aulas && aulas.length === 0 && (
            <p className="text-muted-foreground">Sem marcações futuras para cancelar.</p>
          )}

          {aulas && aulas.length > 0 && (
            <div className="space-y-3">
              {aulas.map((a) => {
                const permite = podeCancelar(a.data, a.hora);
                return (
                  <div key={a.id} className="border border-border p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-bold capitalize">{a.tipo === "teorica" ? "Teórica" : "Prática"} · {a.data} · {a.hora.slice(0,5)}</div>
                      <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                        {a.estado}{a.instrutor?.nome ? ` · ${a.instrutor.nome}` : ""}
                      </div>
                    </div>
                    <button onClick={() => cancelar(a)} disabled={!permite}
                      className="px-4 py-2 text-xs font-bold uppercase tracking-widest border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground disabled:opacity-40 disabled:cursor-not-allowed">
                      {permite ? "Cancelar" : "Prazo expirado"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {alunoId && aulas && (
            <button onClick={() => { setAulas(null); setAlunoId(null); }} className="mt-6 text-xs font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground">
              ← Nova pesquisa
            </button>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
