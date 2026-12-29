export interface Contagens {
  teoricasRealizadas: number;
  praticasRealizadas: number;
  teoricasNecessarias: number;
  praticasNecessarias: number;
}

// Progresso da formação: aulas realizadas face às necessárias (nunca acima de 100%).
export function calcularProgresso(c: Contagens) {
  const t = Math.min(c.teoricasRealizadas, c.teoricasNecessarias);
  const p = Math.min(c.praticasRealizadas, c.praticasNecessarias);
  const total = c.teoricasNecessarias + c.praticasNecessarias;
  const teoricasEmFalta = c.teoricasNecessarias - t;
  const praticasEmFalta = c.praticasNecessarias - p;
  return {
    teoricasEmFalta,
    praticasEmFalta,
    emFalta: teoricasEmFalta + praticasEmFalta,
    percentagem: total === 0 ? 0 : Math.round(((t + p) / total) * 100),
  };
}
