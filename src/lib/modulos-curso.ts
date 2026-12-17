import type { Aula, Modulo } from "@/api/cursos";

export interface GrupoAulas {
  /** null para as aulas que não estão em nenhum módulo. */
  modulo: Modulo | null;
  aulas: Aula[];
}

export const TITULO_SEM_MODULO = "Outras aulas";

/**
 * Agrupa as aulas pelos módulos do curso, na ordem dos módulos.
 * Aulas sem módulo (ou com um módulo que já não existe) ficam num grupo final.
 * Módulos vazios só aparecem com `incluirVazios` (útil na gestão do curso).
 */
export function agruparAulasPorModulo(
  modulos: Modulo[] = [],
  aulas: Aula[] = [],
  { incluirVazios = false } = {}
): GrupoAulas[] {
  const ordenados = [...modulos].sort((a, b) => a.ordem - b.ordem);
  const ids = new Set(ordenados.map((m) => m.id));
  const porOrdem = [...aulas].sort((a, b) => a.ordem - b.ordem);

  const grupos: GrupoAulas[] = ordenados.map((modulo) => ({
    modulo,
    aulas: porOrdem.filter((a) => a.moduloId === modulo.id),
  }));

  const semModulo = porOrdem.filter((a) => !a.moduloId || !ids.has(a.moduloId));
  if (semModulo.length) grupos.push({ modulo: null, aulas: semModulo });

  return incluirVazios ? grupos : grupos.filter((g) => g.aulas.length > 0);
}

/** As aulas na ordem em que o aluno as segue: módulo a módulo. */
export function ordenarAulasPorModulo(modulos: Modulo[] = [], aulas: Aula[] = []): Aula[] {
  return agruparAulasPorModulo(modulos, aulas).flatMap((g) => g.aulas);
}
