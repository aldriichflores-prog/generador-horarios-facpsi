// Cómo se comparan las palabras de una búsqueda con las de cada programa.
import { sinAcentos } from '../nombres.ts';
import type { Programa } from '../../tiposProgramas.ts';

const VACIAS = new Set(
  'de del la las los el y e en a al para con por un una que o u su sus me mi gustaria quiero trabajar trabajo hacer algo sobre'.split(' '),
);

/** Lo importante de cada palabra, para que "talleres" también encuentre "taller". */
function raiz(palabra: string): string {
  if (palabra.length > 7) return palabra.slice(0, 7);
  return palabra.length > 4 ? palabra.replace(/(es|s)$/, '') : palabra;
}

// Cada palabra empieza con un espacio y se compara desde ahí: "rata" no debe encontrar "tratamiento".
export const raicesDe = (texto: string): string[] => [
  ...new Set(
    sinAcentos(texto)
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length > 2 && !VACIAS.has(p))
      .map((p) => ` ${raiz(p)}`),
  ),
];
const palabras = (texto: string) => ` ${sinAcentos(texto).replace(/[^a-z0-9]+/g, ' ')}`;

interface Indice {
  nombre: string;
  /** Objetivo y dependencia */
  resto: string;
  actividades: string[];
}
const indices = new WeakMap<Programa, Indice>();

/** Los textos del programa, listos para buscar raíces con includes(). */
export function indiceDe(p: Programa): Indice {
  let indice = indices.get(p);
  if (!indice) {
    indice = {
      nombre: palabras(p.nombre),
      resto: palabras(`${p.objetivo} ${p.dependencia}`),
      actividades: p.actividades.map(palabras),
    };
    indices.set(p, indice);
  }
  return indice;
}

/** Actividades con más palabras de la búsqueda y cuántas son. Si ninguna tiene, devuelve todas con 0. */
export function mejoresActividades(p: Programa, raices: string[]): { cuales: number[]; cuantas: number } {
  const conteos = indiceDe(p).actividades.map((a) => raices.filter((r) => a.includes(r)).length);
  const cuantas = Math.max(0, ...conteos);
  return { cuales: conteos.flatMap((n, i) => (n === cuantas ? [i] : [])), cuantas };
}
