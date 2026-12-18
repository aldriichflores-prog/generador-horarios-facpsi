import type { Curso } from '../tipos.ts';

/** Rango de créditos recomendado según el semestre elegido. */
export function rangoIdeal(semestre: string) {
  const sem = parseInt(semestre);
  if (sem === 2) return { min: 40, max: 40 };
  if (sem === 4) return { min: 44, max: 44 };
  if (semestre === 'adicional') return { min: 31, max: 41 };
  return { min: 37, max: 41 };
}

export const sumarCreditos = (cursos: Curso[]) => cursos.reduce((suma, c) => suma + (c.creditos || 0), 0);

export function tieneCreditosIdeales(cursos: Curso[], semestre: string) {
  const { min, max } = rangoIdeal(semestre);
  const total = sumarCreditos(cursos);
  return total >= min && total <= max;
}
