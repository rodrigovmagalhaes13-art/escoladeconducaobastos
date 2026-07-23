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

// Horas disponíveis para aulas práticas (por instrutor, entre 09:00 e 19:00 de segunda a sábado)
export const PRATICA_HORAS = [
  "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00",
];

// Retorna as próximas N datas com sessão teórica disponível
export function proximasDatasTeoricas(rule: TeoricaSlotRule, dias = 30): Date[] {
  const now = new Date();
  const min = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const out: Date[] = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (rule.weekdays.includes(d.getDay())) {
      // A sessão começa em rule.start desse dia; deve ser >= min
      const [h, m] = rule.start.split(":").map(Number);
      const sessionStart = new Date(d);
      sessionStart.setHours(h, m, 0, 0);
      if (sessionStart >= min) out.push(d);
    }
  }
  return out;
}

// Próximas datas úteis (Seg-Sáb) para aulas práticas, respeitando 24h de antecedência
export function proximasDatasPraticas(dias = 30): Date[] {
  const now = new Date();
  const min = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const out: Date[] = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (d.getDay() === 0) continue; // Domingo fechado
    // Pelo menos uma hora do dia >= min
    const [h, m] = PRATICA_HORAS[PRATICA_HORAS.length - 1].split(":").map(Number);
    const end = new Date(d);
    end.setHours(h, m, 0, 0);
    if (end >= min) out.push(d);
  }
  return out;
}

export function formatDatePT(d: Date): string {
  return d.toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
