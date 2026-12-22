import { describe, expect, it } from "vitest";
import { getInstrutorAtribuido } from "@/lib/booking";

describe("instrutor atribuído ao aluno", () => {
  it("usa o instrutor registado pela escola", () => {
    expect(getInstrutorAtribuido({ instrutor_id: "instrutor-1", instrutor_nome: "João" })).toEqual({
      id: "instrutor-1",
      nome: "João",
    });
  });

  it("não permite inventar um instrutor quando ainda não existe atribuição", () => {
    expect(getInstrutorAtribuido({ instrutor_id: null, instrutor_nome: null })).toBeNull();
    expect(getInstrutorAtribuido(null)).toBeNull();
  });
});
