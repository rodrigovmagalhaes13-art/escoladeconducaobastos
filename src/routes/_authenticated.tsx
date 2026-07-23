import { createFileRoute, useNavigate, Outlet, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  component: AuthGate,
});

function AuthGate() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [role, setRole] = useState<"admin" | "instrutor" | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) navigate({ to: "/auth" });
    });
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { navigate({ to: "/auth" }); return; }
      setEmail(data.user.email ?? "");
      const { data: rs } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      const roles = rs?.map((r) => r.role) ?? [];
      if (roles.includes("admin")) setRole("admin");
      else if (roles.includes("instrutor")) setRole("instrutor");
      else { toast.error("Sem permissões."); await supabase.auth.signOut(); navigate({ to: "/auth" }); return; }
      setReady(true);
    })();
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function logout() { await supabase.auth.signOut(); navigate({ to: "/auth" }); }

  if (!ready) return <div className="min-h-screen grid place-items-center text-muted-foreground">A carregar…</div>;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="text-xl font-extrabold uppercase tracking-tighter">Bastos</Link>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {role === "admin" ? "Administração" : "Instrutor"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground hidden sm:inline">{email}</span>
            <button onClick={logout} className="px-4 py-2 text-xs font-bold uppercase tracking-widest border border-border hover:bg-secondary">Sair</button>
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
