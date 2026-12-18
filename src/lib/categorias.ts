// Categorias de carta disponíveis. Um aluno pode ter mais do que uma;
// ficam guardadas num único texto separado por vírgulas (ex.: "B, A2").
export const CATEGORIAS = ["A1", "A2", "B", "C", "CE"] as const;
export type Categoria = (typeof CATEGORIAS)[number];

const isCategoria = (v: string): v is Categoria => (CATEGORIAS as readonly string[]).includes(v);

export function parseCategorias(texto: string | null | undefined): Categoria[] {
  const out: Categoria[] = [];
  for (const parte of (texto ?? "").split(/[,+/;]|\s+e\s+/i)) {
    const c = parte.trim().toUpperCase();
    if (isCategoria(c) && !out.includes(c)) out.push(c);
  }
  return out;
}

export function formatCategorias(cats: readonly Categoria[]): string {
  return cats.join(", ");
}

export function toggleCategoria(cats: readonly Categoria[], c: Categoria): Categoria[] {
  return cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c];
}
