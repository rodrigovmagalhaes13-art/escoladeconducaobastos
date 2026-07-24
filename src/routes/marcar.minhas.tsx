import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteNav, SiteFooter } from "@/components/site-nav";
import { toast } from "sonner";

export const Route = createFileRoute("/marcar/minhas")({
  head: () => ({ meta: [{ title: "As Minhas Aulas — Bastos" }] }),
  component: MinhasAulasPage,
});

type Aula = {
  id: string; tipo: string; data: string; hora: string; estado: string;
  instrutor_nome: string | null;
};

const ESTADO_STYLE: Record<string, { label: string; cls: string }> = {
  pendente: { label: "Aguarda confirmação", cls: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  aceite: { label: "Aceite", cls: "bg-green-100 text-green-800 border-green-300" },
  confirmada: { label: "Confirmada", cls: "bg-green-100 text-green-800 border-green-300" },
  recusada: { label: "Recusada pelo instrutor", cls: "bg-red-100 text-red-800 border-red-300" },
  concluida: { label: "Concluída", cls: "bg-blue-100 text-blue-800 border-blue-300" },
  cancelada: { label: "Cancelada", cls: "bg-gray-100 text-gray-700 border-gray-300" },
};

function MinhasAulasPage() {
  const [nome, setNome] = useState("");
  const [nif, setNif] = useState("");
  const [loading, setLoading] = useState(false);
  const [aulas, setAulas] = useState<Aula[] | null>(null);

  async function procurar() {
    if (!nome.trim() || !/^\d{9}$/.test(nif.trim())) {
      toast.error("Preencha nome e NIF (9 dígitos).");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("listar_aulas_aluno", {
      _nome: nome.trim(), _nif: nif.trim(),
    });
    setLoading(false);
    if (error) { toast.error("Erro ao consultar."); return; }
    setAulas((data ?? []) as Aula[]);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <Link to="/marcar" className="font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Voltar</Link>
          <h1 className="text-5xl font-extrabold tracking-tighter mt-6 mb-2">As Minhas Aulas</h1>
          <p className="text-muted-foreground mb-10 text-sm">Consulte o estado das suas marcações — aceites, recusadas ou por confirmar.</p>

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
                className="w-full py-4 bg-primary text-white font-bold uppercase tracking-widest text-sm hover:brightness-110 disabled:opacity-50">
                {loading ? "A procurar..." : "Ver Aulas"}
              </button>
            </div>
          )}

          {aulas && aulas.length === 0 && (
            <div className="border border-border p-6 text-center">
              <p className="text-muted-foreground">Não encontrámos marcações com esses dados.</p>
            </div>
          )}

          {aulas && aulas.length > 0 && (
            <div className="space-y-3">
              {aulas.map((a) => {
                const est = ESTADO_STYLE[a.estado] ?? { label: a.estado, cls: "bg-gray-100 text-gray-700 border-gray-300" };
                return (
                  <div key={a.id} className="border border-border p-4">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <div className="font-bold">
                          {a.tipo === "teorica" ? "Teórica" : "Prática"} · {a.data} · {a.hora.slice(0,5)}
                        </div>
                        {a.instrutor_nome && (
                          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                            Instrutor: {a.instrutor_nome}
                          </div>
                        )}
                      </div>
                      <span className={`px-3 py-1 text-[10px] font-mono uppercase tracking-widest border ${est.cls}`}>
                        {est.label}
                      </span>
                    </div>
                    {a.estado === "recusada" && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        O instrutor não pôde aceitar este horário. <Link to="/marcar" className="text-primary underline">Marque uma nova aula</Link>.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {aulas && (
            <button onClick={() => setAulas(null)} className="mt-6 text-xs font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground">
              ← Nova pesquisa
            </button>
          )}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
