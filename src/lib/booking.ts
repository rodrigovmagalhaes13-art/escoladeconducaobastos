// Regras de negócio para marcações
export type TeoricaPeriod = "manha" | "tarde" | "pos_laboral";

export interface TeoricaSlotRule {
  period: TeoricaPeriod;
  label: string;
  weekdays: number[]; // 0=Dom, 1=Seg ... 6=Sáb
  start: string; // "HH:MM"
  end: string;
}

// Regras fixas fornecidas pelo cliente
export const TEORICA_RULES: TeoricaSlotRule[] = [
  { period: "manha", label: "Manhã 11:00–13:00", weekdays: [1, 3, 5], start: "11:00", end: "13:00" },
  { period: "tarde", label: "Tarde 16:00–18:00", weekdays: [1, 2, 3, 4], start: "16:00", end: "18:00" },
  { period: "pos_laboral", label: "Pós-Laboral 18:00–20:00", weekdays: [2, 4], start: "18:00", end: "20:00" },
];

export const TEORICA_CAPACIDADE = 20;

export interface AlunoComInstrutorAtribuido {
  instrutor_id: string | null;
  instrutor_nome: string | null;
}

// O aluno usa sempre o instrutor que a escola lhe atribuiu; nunca escolhe outro na marcação.
export function getInstrutorAtribuido(aluno: AlunoComInstrutorAtribuido | null) {
  if (!aluno?.instrutor_id) return null;
  return {
    id: aluno.instrutor_id,
    nome: aluno.instrutor_nome ?? "Instrutor atribuído",
  };
}

// Horas disponíveis para aulas práticas (por instrutor, entre 09:00 e 19:00 de segunda a sábado)
export const PRATICA_HORAS = [
  "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00",
];

// Retorna as próximas N datas com sessão teórica disponível (mín. 48h de antecedência)
export function proximasDatasTeoricas(rule: TeoricaSlotRule, dias = 30): Date[] {
  const now = new Date();
  const min = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const out: Date[] = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (rule.weekdays.includes(d.getDay())) {
      const [h, m] = rule.start.split(":").map(Number);
      const sessionStart = new Date(d);
      sessionStart.setHours(h, m, 0, 0);
      if (sessionStart >= min) out.push(d);
    }
  }
  return out;
}

// Próximas datas úteis (Seg-Sáb) para aulas práticas, respeitando 48h de antecedência
export function proximasDatasPraticas(dias = 30): Date[] {
  const now = new Date();
  const min = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const out: Date[] = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (d.getDay() === 0) continue;
    const [h, m] = PRATICA_HORAS[PRATICA_HORAS.length - 1].split(":").map(Number);
    const end = new Date(d);
    end.setHours(h, m, 0, 0);
    if (end >= min) out.push(d);
  }
  return out;
}

// Regra de cancelamento: até 24h antes do início da aula.
export function podeCancelar(dataISO: string, horaHM: string): boolean {
  const [h, m] = horaHM.slice(0, 5).split(":").map(Number);
  const start = new Date(`${dataISO}T00:00:00`);
  start.setHours(h, m, 0, 0);
  return start.getTime() - Date.now() >= 24 * 60 * 60 * 1000;
}

export function formatDatePT(d: Date): string {
  return d.toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
