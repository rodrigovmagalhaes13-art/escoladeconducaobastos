import { describe, expect, it } from "vitest";
import { escolherPapel, destinoPorPapel, destinoDaEntrada } from "@/lib/papeis";
import { contaParaProgresso } from "@/lib/estados";
import { calcularProgresso } from "@/lib/progresso";
import { podeCancelar, podeMarcar } from "@/lib/booking";

const HORA = 3600_000;
const agora = new Date("2027-03-10T10:00:00").getTime();

describe("acesso por tipo de utilizador", () => {
  it("a entrada do aluno só abre o painel individual do aluno", () => {
    expect(destinoDaEntrada("aluno", false)).toBe("/aluno");
    expect(destinoDaEntrada("admin", false)).toBeNull();
    expect(destinoDaEntrada("instrutor", false)).toBeNull();
  });
  it("a entrada da escola mantém os painéis da secretaria e instrutores separados", () => {
    expect(destinoDaEntrada("admin", true)).toBe("/admin");
    expect(destinoDaEntrada("instrutor", true)).toBe("/instrutor");
    expect(destinoDaEntrada("aluno", true)).toBeNull();
    expect(destinoDaEntrada(null, false)).toBe("/pendente");
  });
  it("uma conta por validar não entra em nenhuma área", () => {
    expect(escolherPapel("pendente", ["aluno"])).toBeNull();
    expect(escolherPapel("recusada", ["admin"])).toBeNull();
    expect(destinoPorPapel(null)).toBe("/pendente");
  });
  it("uma conta aprovada vai para a área do seu tipo", () => {
    expect(destinoPorPapel(escolherPapel("aprovada", ["aluno"]))).toBe("/aluno");
    expect(destinoPorPapel(escolherPapel("aprovada", ["instrutor"]))).toBe("/instrutor");
    expect(destinoPorPapel(escolherPapel("aprovada", ["admin", "instrutor"]))).toBe("/admin");
  });
  it("uma conta aprovada sem permissões não entra em nenhuma área", () => {
    expect(escolherPapel("aprovada", [])).toBeNull();
  });
});

describe("progresso da formação", () => {
  it("só as aulas realizadas contam", () => {
    expect(contaParaProgresso("concluida")).toBe(true);
    for (const e of ["pendente", "aceite", "recusada", "cancelada", "falta"] as const) {
      expect(contaParaProgresso(e)).toBe(false);
    }
  });
  it("calcula as aulas em falta e a percentagem", () => {
    expect(calcularProgresso({ teoricasRealizadas: 14, praticasRealizadas: 16, teoricasNecessarias: 28, praticasNecessarias: 32 }))
      .toEqual({ teoricasEmFalta: 14, praticasEmFalta: 16, emFalta: 30, percentagem: 50 });
  });
  it("nunca passa dos 100%", () => {
    expect(calcularProgresso({ teoricasRealizadas: 40, praticasRealizadas: 40, teoricasNecessarias: 28, praticasNecessarias: 32 }).percentagem).toBe(100);
  });
});

describe("prazos das marcações", () => {
  it("marcar exige 48 horas de antecedência", () => {
    expect(podeMarcar("2027-03-12", "10:00", agora)).toBe(true);
    expect(podeMarcar("2027-03-12", "09:00", agora)).toBe(false);
  });
  it("cancelar é possível até 24 horas antes", () => {
    expect(podeCancelar("2027-03-11", "10:00", agora)).toBe(true);
    expect(podeCancelar("2027-03-11", "10:00", agora + HORA)).toBe(false);
  });
});
