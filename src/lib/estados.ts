import type { Database } from "@/integrations/supabase/types";

export type AulaEstado = Database["public"]["Enums"]["aula_estado"];
export type AulaTipo = Database["public"]["Enums"]["aula_tipo"];
export type ExameEstado = Database["public"]["Enums"]["exame_estado"];
export type ExameTipo = Database["public"]["Enums"]["exame_tipo"];

export const ESTADOS_AULA: AulaEstado[] = ["pendente", "aceite", "recusada", "concluida", "cancelada", "falta"];

export const ESTADO_AULA: Record<AulaEstado, { label: string; cls: string }> = {
  pendente: { label: "Pendente", cls: "bg-warning/20 text-warning-foreground border-warning/50" },
  aceite: { label: "Confirmada", cls: "bg-success/15 text-success border-success/40" },
  recusada: { label: "Recusada", cls: "bg-destructive/10 text-destructive border-destructive/40" },
  concluida: { label: "Realizada", cls: "bg-primary/10 text-primary border-primary/40" },
  cancelada: { label: "Cancelada", cls: "bg-muted text-muted-foreground border-border" },
  falta: { label: "Falta de comparência", cls: "bg-foreground text-background border-foreground" },
};

// Só as aulas realizadas contam para o progresso da formação.
export function contaParaProgresso(estado: AulaEstado): boolean {
  return estado === "concluida";
}

export const TIPO_AULA: Record<AulaTipo, string> = { teorica: "Teórica", pratica: "Prática" };

export const ESTADO_EXAME: Record<ExameEstado, { label: string; cls: string }> = {
  por_marcar: { label: "Por marcar", cls: "bg-muted text-muted-foreground border-border" },
  marcado: { label: "Marcado", cls: "bg-warning/20 text-warning-foreground border-warning/50" },
  aprovado: { label: "Aprovado", cls: "bg-success/15 text-success border-success/40" },
  reprovado: { label: "Reprovado", cls: "bg-destructive/10 text-destructive border-destructive/40" },
};
export const TIPO_EXAME: Record<ExameTipo, string> = { teorico: "Exame teórico", pratico: "Exame prático" };
