import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import { ESTADO_AULA, ESTADO_EXAME, type AulaEstado, type ExameEstado } from "@/lib/estados";

export const inputCls =
  "w-full border border-border bg-background px-3 py-2.5 text-sm focus:outline-hidden focus:border-primary disabled:bg-muted disabled:text-muted-foreground";
const btnBase =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed";
export const btnPrimario = `${btnBase} bg-primary text-primary-foreground hover:brightness-110`;
export const btnSecundario = `${btnBase} border border-border bg-background text-foreground hover:bg-secondary`;
export const btnPerigo = `${btnBase} border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground`;
export const btnSucesso = `${btnBase} bg-success text-success-foreground hover:brightness-110`;
export const btnMini = "!px-2.5 !py-1.5 !text-[10px]";
export const rotulo = "font-mono text-[10px] uppercase tracking-widest text-muted-foreground";

export function Campo({ label, children, nota }: { label: string; children: ReactNode; nota?: string }) {
  return (
    <div>
      <label className="block">
        <span className={`${rotulo} block mb-1.5`}>{label}</span>
        {children}
      </label>
      {nota && <p className="text-xs text-muted-foreground mt-1">{nota}</p>}
    </div>
  );
}

export function Titulo({ titulo, sub, acao }: { titulo: string; sub?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tighter">{titulo}</h1>
        {sub && <p className="text-muted-foreground text-sm mt-1">{sub}</p>}
      </div>
      {acao}
    </div>
  );
}

export function Cartao({ titulo, acao, children, className = "" }: { titulo?: string; acao?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-background border border-border p-5 sm:p-6 ${className}`}>
      {(titulo || acao) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          {titulo && <h2 className={rotulo}>{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, valor, icon: Icon, nota }: { label: string; valor: ReactNode; icon: LucideIcon; nota?: string }) {
  return (
    <div className="bg-background border border-border p-5">
      <div className="flex items-start justify-between gap-2">
        <span className={rotulo}>{label}</span>
        <Icon className="size-4 text-primary shrink-0" aria-hidden />
      </div>
      <div className="text-4xl font-extrabold tracking-tighter mt-3">{valor}</div>
      {nota && <div className="text-xs text-muted-foreground mt-1">{nota}</div>}
    </div>
  );
}

export function Barra({ label, valor, max }: { label: string; valor: number; max: number }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((valor / max) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-semibold">{label}</span>
        <span className="font-mono text-xs text-muted-foreground">{Math.min(valor, max)} / {max}</span>
      </div>
      <div className="h-2.5 bg-secondary border border-border" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function EstadoBadge({ estado }: { estado: AulaEstado }) {
  const e = ESTADO_AULA[estado];
  return <span className={`inline-block border px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest whitespace-nowrap ${e.cls}`}>{e.label}</span>;
}
export function ExameBadge({ estado }: { estado: ExameEstado }) {
  const e = ESTADO_EXAME[estado];
  return <span className={`inline-block border px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest whitespace-nowrap ${e.cls}`}>{e.label}</span>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground py-6 text-center border border-dashed border-border">{children}</p>;
}

export function Modal({ titulo, onClose, children, largo = false }: { titulo: string; onClose: () => void; children: ReactNode; largo?: boolean }) {
  return (
    <div className="fixed inset-0 bg-foreground/50 z-50 grid place-items-center p-4 overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={titulo}
        className={`bg-background border border-border w-full ${largo ? "max-w-3xl" : "max-w-lg"} p-5 sm:p-6 my-8 max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 mb-5">
          <h3 className="text-2xl font-extrabold tracking-tighter">{titulo}</h3>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 hover:bg-secondary"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
