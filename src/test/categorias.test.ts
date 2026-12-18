import { describe, expect, it } from "vitest";
import { formatCategorias, parseCategorias, toggleCategoria } from "@/lib/categorias";

describe("categorias do aluno", () => {
  it("um aluno pode ter mais do que uma categoria", () => {
    expect(parseCategorias("B + A2")).toEqual(["B", "A2"]);
    expect(parseCategorias("B, A2")).toEqual(["B", "A2"]);
    expect(formatCategorias(["B", "A2"])).toBe("B, A2");
  });
  it("CE não é confundido com C", () => {
    expect(parseCategorias("CE")).toEqual(["CE"]);
  });
  it("marcar e desmarcar uma categoria", () => {
    expect(toggleCategoria(["B"], "A2")).toEqual(["B", "A2"]);
    expect(toggleCategoria(["B", "A2"], "B")).toEqual(["A2"]);
  });
});
