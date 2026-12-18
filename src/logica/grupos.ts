import { obtenerChoques } from './choques.ts';
import { ACA_PRACTICA, ACA_TEORIA } from './generador.ts';
import type { Curso } from '../tipos.ts';

/** Grupos de una materia, ordenados por número de grupo. */
export function gruposDe(cursos: Curso[], asignatura: string): Curso[] {
  return cursos
    .filter((c) => c.asignatura === asignatura)
    .sort((a, b) => parseInt(a.grupo) - parseInt(b.grupo) || a.grupo.localeCompare(b.grupo));
}

/** En 4.º, teoría y práctica de ACA III deben corresponder entre sí. */
function incumpleParACA(curso: Curso, horario: Curso[]): boolean {
  if (curso.asignatura === ACA_PRACTICA) {
    const teoria = horario.find((c) => c.asignatura === ACA_TEORIA);
    return teoria !== undefined && !teoria.observaciones.includes(curso.grupo);
  }
  if (curso.asignatura === ACA_TEORIA) {
    const practica = horario.find((c) => c.asignatura === ACA_PRACTICA);
    return practica !== undefined && !curso.observaciones.includes(practica.grupo);
  }
  return false;
}

/** La otra mitad de ACA III que falta por inscribir, o null. */
export function faltanteACA(horario: Curso[]): string | null {
  const tiene = (nombre: string) => horario.some((c) => c.asignatura === nombre);
  if (tiene(ACA_TEORIA) && !tiene(ACA_PRACTICA)) return ACA_PRACTICA;
  if (tiene(ACA_PRACTICA) && !tiene(ACA_TEORIA)) return ACA_TEORIA;
  return null;
}

export interface Situacion {
  estado: 'inscrita' | 'bloqueada' | 'traslape' | 'default';
  conflictos: Curso[];
}

/** Situación de un grupo frente al horario actual. */
export function situacionDeGrupo(curso: Curso, horario: Curso[], actividades: Curso[]): Situacion {
  if (horario.some((c) => c.id_unico === curso.id_unico)) return { estado: 'inscrita', conflictos: [] };
  if (incumpleParACA(curso, horario)) return { estado: 'bloqueada', conflictos: [] };
  const otros = horario.filter((c) => c.asignatura !== curso.asignatura);
  const conflictos = obtenerChoques(curso, [...otros, ...actividades]);
  return { estado: conflictos.length ? 'traslape' : 'default', conflictos };
}
