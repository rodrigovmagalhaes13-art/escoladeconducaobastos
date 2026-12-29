import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Campo, btnPrimario, inputCls } from "@/components/ui-bastos";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nova palavra-passe — Escola de Condução Bastos" }, { name: "robots", content: "noindex" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<"a_verificar" | "pronto" | "invalido">("a_verificar");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const recuperacao = window.location.hash.includes("type=recovery") || window.location.search.includes("code=");
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === "PASSWORD_RECOVERY" || (sessao && recuperacao)) setEstado("pronto");
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setEstado("pronto");
      else if (!recuperacao) setEstado("invalido");
    });
    const t = window.setTimeout(() => setEstado((e) => (e === "a_verificar" ? "invalido" : e)), 8000);
    return () => { sub.subscription.unsubscribe(); window.clearTimeout(t); };
  }, []);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error("A palavra-passe deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirmar) { toast.error("As palavras-passe não coincidem."); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { toast.error("Não foi possível alterar a palavra-passe. Peça uma nova ligação."); return; }
    toast.success("Palavra-passe alterada.");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-secondary grid place-items-center p-4">
      <div className="w-full max-w-md bg-background border border-border p-6 sm:p-8">
        <h1 className="text-3xl font-extrabold tracking-tighter mb-2">Nova palavra-passe</h1>
        {estado === "a_verificar" && <p className="text-sm text-muted-foreground">A verificar a ligação…</p>}
        {estado === "invalido" && (
          <>
            <p className="text-sm text-muted-foreground mb-6">Esta ligação não é válida ou já expirou. Peça uma nova na página de entrada.</p>
            <Link to="/auth" className={btnPrimario}>Ir para a entrada</Link>
          </>
        )}
        {estado === "pronto" && (
          <form onSubmit={guardar} className="space-y-4 mt-4">
            <Campo label="Nova palavra-passe" nota="Mínimo de 8 caracteres."><input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Campo>
            <Campo label="Confirmar palavra-passe"><input type="password" autoComplete="new-password" required value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className={inputCls} /></Campo>
            <button type="submit" disabled={loading} className={`${btnPrimario} w-full !py-4`}>{loading ? "A guardar…" : "Guardar palavra-passe"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
