import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/")({
  head: () => ({
    meta: [
      { title: "Marcar Aula — Escola de Condução Bastos" },
      { name: "description", content: "Marque a sua aula teórica ou prática na Escola de Condução Bastos." },
    ],
  }),
  component: MarcarIndex,
});

type Tipo = "teorica" | "pratica";

function MarcarIndex() {
  const navigate = useNavigate();
  const [tipo, setTipo] = useState<Tipo | null>(null);
  const [nome, setNome] = useState("");
  const [nif, setNif] = useState("");
  const [loading, setLoading] = useState(false);

  async function continuar() {
    if (!tipo) { toast.error("Escolha o tipo de aula."); return; }
    if (!nome.trim() || !nif.trim()) { toast.error("Preencha nome e NIF."); return; }
    if (!/^\d{9}$/.test(nif.trim())) { toast.error("NIF deve ter 9 dígitos."); return; }
    setLoading(true);
    const { data, error } = await supabase.rpc("find_or_create_aluno", {
      _nome: nome.trim(), _nif: nif.trim(),
    });
    setLoading(false);
    const aluno = Array.isArray(data) ? data[0] : data;
    if (error || !aluno) { toast.error("Não foi possível registar. Tente novamente."); return; }
    sessionStorage.setItem("aluno", JSON.stringify(aluno));
    navigate({ to: tipo === "teorica" ? "/marcar/teorica" : "/marcar/pratica" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <Link to="/" className="font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Voltar</Link>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tighter mt-6 mb-4">Marcar Aula</h1>
          <p className="text-muted-foreground mb-12">Escolha o tipo de aula e identifique-se para continuar.</p>

          <div className="grid grid-cols-2 gap-4 mb-10">
            {(["teorica", "pratica"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTipo(t)}
                className={`p-8 border-2 text-left transition-all ${
                  tipo === t ? "border-primary bg-primary/5" : "border-border hover:border-foreground/30"
                }`}
              >
                <div className="font-mono text-xs uppercase tracking-widest text-primary mb-2">
                  {t === "teorica" ? "01" : "02"}
                </div>
                <div className="text-2xl font-extrabold tracking-tighter">
                  Aula {t === "teorica" ? "Teórica" : "Prática"}
                </div>
                <div className="text-sm text-muted-foreground mt-2">
                  {t === "teorica" ? "Confirmada automaticamente" : "Aprovação do instrutor"}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-5">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">Nome Completo</label>
              <input
                value={nome} onChange={(e) => setNome(e.target.value)}
                className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary"
                placeholder="Nome como consta na inscrição"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">NIF</label>
              <input
                value={nif} onChange={(e) => setNif(e.target.value.replace(/\D/g, "").slice(0, 9))}
                className="w-full border border-border bg-background px-4 py-3 font-mono focus:outline-none focus:border-primary"
                placeholder="9 dígitos"
              />
            </div>
            <button
              onClick={continuar} disabled={loading}
              className="w-full py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 transition-all disabled:opacity-50"
            >
              {loading ? "A verificar..." : "Continuar"}
            </button>
            <div className="pt-4 border-t border-border space-y-3">
              <Link to="/marcar/minhas"
                className="block w-full py-4 border-2 border-foreground text-foreground text-center font-bold uppercase tracking-widest text-sm hover:bg-foreground hover:text-white transition-all">
                Ver as minhas aulas
              </Link>
              <p className="text-xs text-muted-foreground text-center">
                Já tem uma marcação? <Link to="/marcar/cancelar" className="text-primary underline">Cancelar aqui</Link> (até 24h antes).
              </p>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
