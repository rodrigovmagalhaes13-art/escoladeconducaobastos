import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Área da Escola — Bastos" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) redirectByRole();
    });
  }, []);

  async function redirectByRole() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const r = roles?.map((x) => x.role) ?? [];
    if (r.includes("admin")) navigate({ to: "/admin" });
    else if (r.includes("instrutor")) navigate({ to: "/instrutor" });
    else { await supabase.auth.signOut(); toast.error("Utilizador sem permissões."); }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) { toast.error("Credenciais inválidas."); return; }
    toast.success("Sessão iniciada.");
    redirectByRole();
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="p-6"><Link to="/" className="text-xl font-extrabold uppercase tracking-tighter">Bastos</Link></div>
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-4xl font-extrabold tracking-tighter mb-2">Área da Escola</h1>
          <p className="text-muted-foreground mb-10 text-sm">Acesso reservado a instrutores e administração.</p>
          <form onSubmit={login} className="space-y-5">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">Palavra-passe</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                className="w-full border border-border bg-background px-4 py-3 focus:outline-none focus:border-primary" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-4 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm hover:brightness-110 disabled:opacity-50">
              {loading ? "A entrar..." : "Entrar"}
            </button>
          </form>
          <p className="text-xs text-muted-foreground mt-6 text-center">
            Aluno? <Link to="/marcar" className="text-primary underline">Marque a sua aula aqui</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
