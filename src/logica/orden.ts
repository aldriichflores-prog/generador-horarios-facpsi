import type { CriterioOrden, Curso } from '../tipos.ts';

const DIAS: Record<string, number> = { LUNES: 0, MARTES: 1, MIERCOLES: 2, JUEVES: 3, VIERNES: 4, SABADO: 5 };

const duracion = (c: Curso) => c.sesiones.reduce((suma, s) => suma + (s.min_fin - s.min_inicio), 0);

function primeraSesion(curso: Curso) {
  if (!curso.sesiones.length) return 999999;
  return Math.min(...curso.sesiones.map((s) => (DIAS[s.dia] ?? 9) * 10000 + s.min_inicio));
}

/** Devuelve una copia ordenada; no modifica la lista original. */
export function ordenarCursos(cursos: Curso[], criterio: CriterioOrden): Curso[] {
  const comparadores: Record<CriterioOrden, (a: Curso, b: Curso) => number> = {
    materia: (a, b) => a.asignatura.localeCompare(b.asignatura),
    profesor: (a, b) => a.profesor.localeCompare(b.profesor),
    grupo: (a, b) => {
      const gA = parseInt(a.grupo);
      const gB = parseInt(b.grupo);
      return !isNaN(gA) && !isNaN(gB) ? gA - gB : a.grupo.localeCompare(b.grupo);
    },
    horas: (a, b) => duracion(b) - duracion(a),
    cronologico: (a, b) => primeraSesion(a) - primeraSesion(b),
  };
  return [...cursos].sort(comparadores[criterio]);
}
