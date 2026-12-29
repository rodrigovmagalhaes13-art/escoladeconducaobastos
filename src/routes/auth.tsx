import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { carregarConta } from "@/lib/conta";
import { destinoDaEntrada } from "@/lib/papeis";
import { Campo, btnPrimario, inputCls } from "@/components/ui-bastos";
import logoAsset from "@/assets/logo-bastos.png.asset.json";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { area?: "escola" } =>
    search["area"] === "escola" ? { area: "escola" } : {},
  head: ({ match }) => ({
    meta: [
      { title: match.search.area === "escola" ? "Área da Escola — Escola de Condução Bastos" : "Área de Aluno — Escola de Condução Bastos" },
      { name: "description", content: "Inicie sessão ou crie a sua conta na Escola de Condução Bastos para marcar aulas e acompanhar a sua formação." },
      { property: "og:title", content: "Área de Aluno — Escola de Condução Bastos" },
      { property: "og:description", content: "Inicie sessão ou crie a sua conta para marcar aulas e acompanhar a sua formação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Modo = "entrar" | "registar" | "recuperar";

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const escola = Route.useSearch().area === "escola";
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [aceite, setAceite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState<null | "registo" | "recuperacao">(null);
  const [contaDeOutraArea, setContaDeOutraArea] = useState(false);

  async function encaminhar() {
    const conta = await carregarConta();
    if (!conta) { setContaDeOutraArea(false); return; }
    const destino = destinoDaEntrada(conta.papel, escola);
    setContaDeOutraArea(destino === null);
    if (destino) navigate({ to: destino, replace: true });
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) void encaminhar(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escola]);

  async function trocarConta() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error("Não foi possível terminar a sessão. Tente novamente."); return; }
    setContaDeOutraArea(false);
    setEmail("");
    mudar("entrar");
  }

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      toast.error(error.message.toLowerCase().includes("not confirmed")
        ? "Confirme primeiro o seu email através da ligação que lhe enviámos."
        : "Email ou palavra-passe incorretos.");
      return;
    }
    await encaminhar();
  }

  async function registar(e: FormEvent) {
    e.preventDefault();
    if (nome.trim().length < 3) { toast.error("Indique o seu nome completo."); return; }
    if (password.length < 8) { toast.error("A palavra-passe deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirmar) { toast.error("As palavras-passe não coincidem."); return; }
    if (!aceite) { toast.error("Tem de aceitar a política de privacidade."); return; }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: { emailRedirectTo: `${window.location.origin}/auth`, data: { nome_completo: nome.trim() } },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message.toLowerCase().includes("already") ? "Já existe uma conta com este email." : "Não foi possível criar a conta. Tente novamente.");
      return;
    }
    if (data.session) { await encaminhar(); return; }
    setEnviado("registo");
  }

  async function recuperar(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setLoading(false);
    if (error) { toast.error("Não foi possível enviar o email. Tente novamente dentro de instantes."); return; }
    setEnviado("recuperacao");
  }

  function mudar(m: Modo) { setModo(m); setEnviado(null); setPassword(""); setConfirmar(""); }

  return (
    <div className={`min-h-screen ${escola ? "bg-background" : "bg-secondary"} text-foreground flex flex-col`}>
      <div className="p-6">
        {escola ? <Link to="/" className="text-xl font-extrabold uppercase tracking-tighter">Bastos</Link> : <Link to="/" className="inline-flex items-center gap-3">
          <img src={logoAsset.url} alt="Escola de Condução Bastos" className="h-11 w-auto" />
          <span className="text-sm font-extrabold uppercase tracking-tight leading-tight">Escola de Condução<br /><span className="text-primary">Bastos</span></span>
        </Link>}
      </div>
      <div className={escola ? "flex-1 flex items-center justify-center px-6 py-12" : "flex-1 flex items-start sm:items-center justify-center px-4 pb-12"}>
        <div className={escola ? "w-full max-w-md" : "w-full max-w-md bg-background border border-border p-6 sm:p-8"}>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tighter mb-2">{escola ? "Área da Escola" : "Área de Aluno"}</h1>
          <p className={`text-muted-foreground ${escola ? "mb-10" : "mb-6"} text-sm`}>{escola ? "Acesso reservado a instrutores e administração." : "Inicie sessão ou crie a sua conta de aluno."}</p>

          {contaDeOutraArea ? (
            <div className="space-y-4" role="status">
              <p className="text-sm text-muted-foreground">{escola
                ? "Tem uma sessão de aluno iniciada. Esta entrada é reservada à secretaria e aos instrutores."
                : "Tem uma sessão da escola iniciada. Para ver o painel individual de um aluno, entre com a conta desse aluno."}</p>
              <button type="button" className={`${btnPrimario} w-full`} onClick={trocarConta}>Entrar com outra conta</button>
              <Link to="/auth" search={escola ? {} : { area: "escola" }} className="block text-center text-sm text-primary underline">
                {escola ? "Aceder à Área de Aluno" : "Aceder à Área da Escola"}
              </Link>
            </div>
          ) : enviado ? (
            <div className="text-center py-4">
              <MailCheck className="size-10 text-primary mx-auto mb-4" aria-hidden />
              <h2 className="text-xl font-extrabold tracking-tight mb-2">Verifique o seu email</h2>
              <p className="text-sm text-muted-foreground mb-6">
                {enviado === "registo"
                  ? `Enviámos uma ligação de confirmação para ${email.trim()}. Depois de confirmar o email, a secretaria valida a sua inscrição.`
                  : `Se existir uma conta com ${email.trim()}, vai receber uma ligação para definir uma nova palavra-passe.`}
              </p>
              <button type="button" className={btnPrimario} onClick={() => mudar("entrar")}>Voltar a iniciar sessão</button>
            </div>
          ) : (
            <>
              {modo !== "recuperar" && !escola && (
                <div role="tablist" className="grid grid-cols-2 border border-border mb-6">
                  {(["entrar", "registar"] as const).map((m) => (
                    <button key={m} type="button" role="tab" aria-selected={modo === m} onClick={() => mudar(m)}
                      className={`py-3 text-xs font-bold uppercase tracking-widest ${modo === m ? "bg-foreground text-background" : "hover:bg-secondary"}`}>
                      {m === "entrar" ? "Iniciar sessão" : "Criar conta"}
                    </button>
                  ))}
                </div>
              )}

              {modo === "entrar" && (
                <form onSubmit={entrar} className={escola ? "space-y-5" : "space-y-4"}>
                  <Campo label="Email"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Campo>
                  <Campo label="Palavra-passe"><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Campo>
                  <button type="submit" disabled={loading} className={`${btnPrimario} w-full !py-4`}>{loading ? "A entrar…" : "Entrar"}</button>
                  <button type="button" onClick={() => mudar("recuperar")} className="block mx-auto text-xs text-primary underline">Esqueci-me da palavra-passe</button>
                </form>
              )}

              {modo === "registar" && !escola && (
                <form onSubmit={registar} className="space-y-4">
                  <Campo label="Nome completo"><input autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} className={inputCls} /></Campo>
                  <Campo label="Email"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Campo>
                  <Campo label="Palavra-passe" nota="Mínimo de 8 caracteres."><input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Campo>
                  <Campo label="Confirmar palavra-passe"><input type="password" autoComplete="new-password" required value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className={inputCls} /></Campo>
                  <label className="flex items-start gap-3 text-sm cursor-pointer">
                    <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 accent-primary" />
                    <span>Li e aceito a <Link to="/privacidade" target="_blank" className="text-primary underline">política de privacidade</Link>.</span>
                  </label>
                  <button type="submit" disabled={loading} className={`${btnPrimario} w-full !py-4`}>{loading ? "A criar conta…" : "Criar conta"}</button>
                  <p className="text-xs text-muted-foreground">Depois do registo, a secretaria confirma que está inscrito na escola antes de ativar a conta.</p>
                </form>
              )}

              {modo === "recuperar" && (
                <form onSubmit={recuperar} className="space-y-4">
                  <h2 className="text-lg font-extrabold tracking-tight">Recuperar palavra-passe</h2>
                  <p className="text-sm text-muted-foreground">Indique o email da sua conta e enviamos-lhe uma ligação para definir uma nova palavra-passe.</p>
                  <Campo label="Email"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Campo>
                  <button type="submit" disabled={loading} className={`${btnPrimario} w-full !py-4`}>{loading ? "A enviar…" : "Enviar ligação"}</button>
                  <button type="button" onClick={() => mudar("entrar")} className="block mx-auto text-xs text-primary underline">Voltar</button>
                </form>
              )}
            </>
          )}
          {escola && <p className="text-xs text-muted-foreground mt-6 text-center">Aluno? <Link to="/auth" search={{}} className="text-primary underline">Aceder à Área de Aluno</Link>.</p>}
        </div>
      </div>
    </div>
  );
}
