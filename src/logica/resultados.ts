import { nombreProfesor } from './nombres.ts';
import type { Curso, Filtros, Resultado } from '../tipos.ts';

/** Profesores que aparecen en los resultados, para el filtro. */
export function profesoresEnResultados(
  resultados: Resultado[],
  nombre: (c: Curso) => string = (c) => c.profesor,
): string[] {
  return [
    ...new Set(
      resultados.flatMap((r) => r.cursos.filter((c) => !c.esActividad).map(nombre)),
    ),
  ].sort();
}

/**
 * @param orden       "dias" | "creditos" | "huecos"
 * @param turno       "" | "matutino" | "vespertino"
 * @param diasLibres  días en los que no debe haber clase
 * @param profesores  el horario debe incluirlos a TODOS
 */
export function filtrarYOrdenar(
  resultados: Resultado[],
  { orden = 'dias', turno = '', diasLibres = [], profesores = [] }: Partial<Filtros> = {},
): Resultado[] {
  const filtrados = resultados.filter(({ cursos }) => {
    if (!profesores.every((p) => cursos.some((c) => c.profesor === p || nombreProfesor(c) === p))) return false;
    const sesiones = cursos.flatMap((c) => c.sesiones);
    if (sesiones.some((s) => diasLibres.includes(s.dia))) return false;
    if (turno === 'matutino' && sesiones.some((s) => parseInt(s.inicio) >= 14)) return false;
    if (turno === 'vespertino' && sesiones.some((s) => parseInt(s.inicio) < 13)) return false;
    return true;
  });

  if (orden === 'dias') filtrados.sort((a, b) => a.dias - b.dias);
  else if (orden === 'creditos') filtrados.sort((a, b) => b.creditos - a.creditos);
  else if (orden === 'huecos') filtrados.sort((a, b) => a.huecos - b.huecos);
  return filtrados;
}
