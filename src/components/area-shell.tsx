import { Link, useNavigate, type LinkProps } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { LogOut, Menu, type LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import logoAsset from "@/assets/logo-bastos.png.asset.json";

export type NavItem = { key: string; label: string; icon: LucideIcon; to?: LinkProps["to"]; badge?: number };

const itemCls =
  "flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-left text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground";

export function AreaShell({ area, nome, email, items, active, onSelect, children, classico = false, titulo, subtitulo }: {
  area: string; nome: string; email: string; items: NavItem[];
  active?: string; onSelect?: (key: string) => void; children: ReactNode;
  classico?: boolean; titulo?: string; subtitulo?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function terminarSessao() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const nav = (
    <nav aria-label={area} className="flex-1 overflow-y-auto py-3">
      {items.map((it) => {
        const conteudo = (
          <>
            <it.icon className="size-4 shrink-0" aria-hidden />
            <span className="flex-1 min-w-0 truncate">{it.label}</span>
            {!!it.badge && <span className="bg-destructive text-destructive-foreground text-[10px] font-mono px-1.5 py-0.5">{it.badge}</span>}
          </>
        );
        return it.to ? (
          <Link key={it.key} to={it.to} activeOptions={{ exact: true }} className={itemCls} onClick={() => setAberto(false)}>{conteudo}</Link>
        ) : (
          <button key={it.key} type="button" data-status={active === it.key ? "active" : undefined} className={itemCls}
            onClick={() => { onSelect?.(it.key); setAberto(false); }}>{conteudo}</button>
        );
      })}
    </nav>
  );

  const rodape = (
    <div className="border-t border-border p-4">
      <div className="text-sm font-bold truncate">{nome || "Utilizador"}</div>
      <div className="text-xs text-muted-foreground truncate mb-3">{email}</div>
      <button type="button" onClick={terminarSessao}
        className="flex w-full items-center justify-center gap-2 border border-border px-3 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-secondary">
        <LogOut className="size-4" aria-hidden /> Terminar sessão
      </button>
    </div>
  );

  const marca = (
    <Link to="/" className="flex items-center gap-3 px-4 h-16 border-b border-border shrink-0">
      <img src={logoAsset.url} alt="Escola de Condução Bastos" className="h-9 w-auto" />
      <span className="text-xs font-extrabold uppercase tracking-tight leading-tight">
        Bastos<br /><span className="text-primary">{area}</span>
      </span>
    </Link>
  );

  if (classico) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <Link to="/" className="text-xl font-extrabold uppercase tracking-tighter">Bastos</Link>
            <div className="flex items-center gap-4 min-w-0">
              <span className="hidden sm:block text-xs text-muted-foreground truncate max-w-64">{nome || email}</span>
              <button type="button" onClick={terminarSessao} className="flex items-center gap-2 border border-border px-3 py-2 text-xs font-bold uppercase tracking-widest hover:bg-secondary">
                <LogOut className="size-4" aria-hidden /> Terminar sessão
              </button>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-6 py-12 min-w-0">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tighter mb-2">{titulo ?? area}</h1>
          {subtitulo && <p className="text-muted-foreground text-sm mb-8">{subtitulo}</p>}
          <nav aria-label={area} className="flex flex-wrap gap-2 mb-8 border-b border-border">
            {items.map((it) => (
              <button key={it.key} type="button" aria-label={it.label} aria-current={active === it.key ? "page" : undefined}
                onClick={() => onSelect?.(it.key)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-widest border-b-2 -mb-px ${active === it.key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                {it.label}
                {!!it.badge && <span className="bg-destructive text-destructive-foreground text-[10px] font-mono px-1.5 py-0.5">{it.badge}</span>}
              </button>
            ))}
          </nav>
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary text-foreground lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden lg:flex flex-col bg-background border-r border-border sticky top-0 h-screen">
        {marca}{nav}{rodape}
      </aside>
      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-40 bg-background border-b border-border h-16 flex items-center justify-between pr-3">
          {marca}
          <Sheet open={aberto} onOpenChange={setAberto}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Abrir menu" className="p-2 border border-border hover:bg-secondary"><Menu className="size-5" /></button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 flex flex-col gap-0">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Navegação da {area}</SheetDescription>
              {marca}{nav}{rodape}
            </SheetContent>
          </Sheet>
        </header>
        <main className="p-4 sm:p-8 max-w-6xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
