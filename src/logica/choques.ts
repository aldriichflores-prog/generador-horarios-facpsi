import { convertirMinutos, normalizarDia } from './tiempo.ts';
import type { Curso, Sesion } from '../tipos.ts';

function minutosDe(sesion: Sesion, campoMin: 'min_inicio' | 'min_fin', campoHora: 'inicio' | 'fin'): number {
  if (!sesion) return 0;
  const valor = Number(sesion[campoMin]);
  return Number.isFinite(valor) ? valor : convertirMinutos(sesion[campoHora]);
}

function seTraslapan(s1: Sesion, s2: Sesion): boolean {
  if (normalizarDia(s1.dia) !== normalizarDia(s2.dia)) return false;
  return (
    minutosDe(s1, 'min_inicio', 'inicio') < minutosDe(s2, 'min_fin', 'fin') &&
    minutosDe(s2, 'min_inicio', 'inicio') < minutosDe(s1, 'min_fin', 'fin')
  );
}

/** Cursos de `lista` que se traslapan con `curso`. */
export function obtenerChoques<T extends Curso>(curso: Curso, lista: T[]): T[] {
  if (!curso || !lista) return [];
  return lista.filter((otro) =>
    (curso.sesiones || []).some((s1) => (otro.sesiones || []).some((s2) => seTraslapan(s1, s2))),
  );
}

export function hayChoque(curso: Curso, lista: Curso[]): boolean {
  return obtenerChoques(curso, lista).length > 0;
}

/** ¿Hay algún traslape dentro de la lista, contando las actividades extra? */
export function hayChoqueEnCombinacion(cursos: Curso[], actividades: Curso[] = []): boolean {
  const todo = [...cursos, ...actividades];
  for (let i = 0; i < todo.length; i++) {
    for (let j = i + 1; j < todo.length; j++) {
      if (hayChoque(todo[i], [todo[j]])) return true;
    }
  }
  return false;
}
