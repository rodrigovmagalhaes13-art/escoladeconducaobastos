import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import logoAsset from "@/assets/logo-bastos.png.asset.json";

export function SiteNav() {
  const [comSessao, setComSessao] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setComSessao(!!data.session));
  }, []);
  return (
    <nav className="fixed top-0 w-full z-50 border-b border-foreground/5 bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={logoAsset.url} alt="Escola de Condução Bastos" className="h-12 w-auto" />
          <span className="hidden sm:block text-sm font-extrabold tracking-tight uppercase leading-tight">
            Escola de Condução<br />
            <span className="text-primary">Bastos</span>
          </span>
        </Link>
        <div className="hidden md:flex gap-8 text-xs font-medium uppercase tracking-widest">
          <a href="/#categorias" className="hover:text-primary transition-colors">Categorias</a>
          <a href="/#sobre" className="hover:text-primary transition-colors">Sobre Nós</a>
          <a href="/#contactos" className="hover:text-primary transition-colors">Contactos</a>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/auth"
            className="px-5 py-2.5 text-xs font-bold uppercase tracking-widest bg-primary text-white hover:brightness-110 transition-all"
          >
            {comSessao ? "A minha área" : "Área de Aluno"}
          </Link>
          {!comSessao && (
            <Link
              to="/auth"
              search={{ area: "escola" }}
              className="hidden sm:inline-flex px-5 py-2.5 text-xs font-bold uppercase tracking-widest bg-foreground text-white hover:opacity-90 transition-all"
            >
              Área da Escola
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="py-12 px-6 border-t border-border">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-3">
          <img src={logoAsset.url} alt="Escola de Condução Bastos" className="h-10 w-auto" />
          <span className="text-sm font-extrabold uppercase tracking-tight leading-tight">
            Escola de Condução<br />
            <span className="text-primary">Bastos</span>
          </span>
        </div>
        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.2em]">
          © {new Date().getFullYear()} Escola de Condução Bastos · Porto
        </div>
        <div className="flex gap-4 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
          <Link to="/privacidade" className="hover:text-foreground">Privacidade</Link>
          <a href="#" className="hover:text-foreground">Livro de Reclamações</a>
        </div>
      </div>
    </footer>
  );
}
