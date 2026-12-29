// Regras de negócio para marcações
export const ANTECEDENCIA_MARCACAO_HORAS = 48;
export const ANTECEDENCIA_CANCELAMENTO_HORAS = 24;

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;
export const HORAS_PRATICA = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

export interface AlunoComInstrutorAtribuido {
  instrutor_id: string | null;
  instrutor_nome: string | null;
}

// Por defeito o aluno usa o instrutor que a escola lhe atribuiu.
export function getInstrutorAtribuido(aluno: AlunoComInstrutorAtribuido | null) {
  if (!aluno?.instrutor_id) return null;
  return {
    id: aluno.instrutor_id,
    nome: aluno.instrutor_nome ?? "Instrutor atribuído",
  };
}

export function inicioAula(dataISO: string, horaHM: string): Date {
  const [h = 0, m = 0] = horaHM.slice(0, 5).split(":").map(Number);
  const d = new Date(`${dataISO}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d;
}

// Marcação: teóricas e práticas exigem 48h de antecedência.
export function podeMarcar(dataISO: string, horaHM: string, agora = Date.now()): boolean {
  return inicioAula(dataISO, horaHM).getTime() - agora >= ANTECEDENCIA_MARCACAO_HORAS * 3600_000;
}

// Cancelamento: até 24h antes do início da aula.
export function podeCancelar(dataISO: string, horaHM: string, agora = Date.now()): boolean {
  return inicioAula(dataISO, horaHM).getTime() - agora >= ANTECEDENCIA_CANCELAMENTO_HORAS * 3600_000;
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function formatDatePT(d: Date): string {
  return d.toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
export function formatDataISO(dataISO: string): string {
  return new Date(`${dataISO}T00:00:00`).toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}
export function hm(hora: string): string {
  return hora.slice(0, 5);
}
export function formatDataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
