import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Conta } from "@/lib/conta";
import { Campo, Cartao, Titulo, btnPrimario, inputCls } from "@/components/ui-bastos";
import { toast } from "sonner";

// Dados pessoais e alteração da palavra-passe do utilizador com sessão iniciada.
export function Perfil({ conta, children }: { conta: Conta; children?: ReactNode }) {
  const router = useRouter();
  const [nome, setNome] = useState(conta.nome);
  const [telefone, setTelefone] = useState(conta.telefone ?? "");
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [aGuardar, setAGuardar] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setAGuardar(true);
    const { error } = await supabase.rpc("atualizar_meu_perfil", { _nome: nome, _telefone: telefone });
    setAGuardar(false);
    if (error) { toast.error(error.message || "Não foi possível guardar."); return; }
    toast.success("Perfil atualizado.");
    await router.invalidate();
  }

  async function mudarPassword(e: FormEvent) {
    e.preventDefault();
    if (nova.length < 8) { toast.error("A palavra-passe deve ter pelo menos 8 caracteres."); return; }
    if (nova !== confirmar) { toast.error("As palavras-passe não coincidem."); return; }
    setAGuardar(true);
    const { error } = await supabase.auth.updateUser({ password: nova, current_password: atual });
    setAGuardar(false);
    if (error) { toast.error("Não foi possível alterar. Verifique a palavra-passe atual."); return; }
    setAtual(""); setNova(""); setConfirmar("");
    toast.success("Palavra-passe alterada.");
  }

  return (
    <div>
      <Titulo titulo="O meu perfil" />
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Cartao titulo="Dados pessoais">
          <form onSubmit={guardar} className="space-y-4">
            <Campo label="Nome completo"><input required value={nome} onChange={(e) => setNome(e.target.value)} className={inputCls} /></Campo>
            <Campo label="Email" nota="Para alterar o email contacte a secretaria."><input value={conta.email} disabled className={inputCls} /></Campo>
            <Campo label="Telefone"><input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} className={inputCls} /></Campo>
            <button type="submit" disabled={aGuardar} className={btnPrimario}>Guardar alterações</button>
          </form>
        </Cartao>
        <Cartao titulo="Alterar palavra-passe">
          <form onSubmit={mudarPassword} className="space-y-4">
            <Campo label="Palavra-passe atual"><input type="password" autoComplete="current-password" required value={atual} onChange={(e) => setAtual(e.target.value)} className={inputCls} /></Campo>
            <Campo label="Nova palavra-passe" nota="Mínimo de 8 caracteres."><input type="password" autoComplete="new-password" required value={nova} onChange={(e) => setNova(e.target.value)} className={inputCls} /></Campo>
            <Campo label="Confirmar nova palavra-passe"><input type="password" autoComplete="new-password" required value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className={inputCls} /></Campo>
            <button type="submit" disabled={aGuardar} className={btnPrimario}>Alterar palavra-passe</button>
          </form>
        </Cartao>
        {children}
      </div>
    </div>
  );
}
