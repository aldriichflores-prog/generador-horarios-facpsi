// Búsqueda por palabras. Se usa cuando no está disponible la búsqueda por significado (puntajes.ts).
import { indiceDe, mejoresActividades, raicesDe } from './palabras.ts';
import type { Programa, ResultadoBusqueda } from '../../tiposProgramas.ts';

/**
 * Primero los que tienen todas las palabras (cercanos) y luego los que tienen al menos la mitad.
 * Si el texto no trae palabras útiles ("quiero trabajar"), devuelve todos.
 */
export function buscarProgramas(texto: string, programas: Programa[]): ResultadoBusqueda[] {
  const raices = raicesDe(texto);
  return programas
    .map((p) => {
      const indice = indiceDe(p);
      const { cuales, cuantas } = mejoresActividades(p, raices);
      let puntos = cuantas * 2;
      let encontradas = 0;
      raices.forEach((r) => {
        const enNombre = indice.nombre.includes(r);
        const enResto = indice.resto.includes(r);
        puntos += (enNombre ? 3 : 0) + (enResto ? 1.5 : 0);
        if (enNombre || enResto || indice.actividades.some((a) => a.includes(r))) encontradas++;
      });
      return { id: p.id, actividad: cuantas ? cuales[0] : null, encontradas, puntos };
    })
    .filter((r) => r.encontradas * 2 >= raices.length)
    .sort((a, b) => b.encontradas - a.encontradas || b.puntos - a.puntos)
    .map(({ id, actividad, encontradas }) => ({ id, actividad, cercano: encontradas === raices.length }));
}
