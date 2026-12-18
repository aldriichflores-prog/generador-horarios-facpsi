// Vectores que calcula recoleccion/programas/vectores.py: cada texto como una lista de números.
// Dos textos con un significado parecido tienen vectores parecidos.
import { sinAcentos } from '../nombres.ts';
import type { Programa } from '../../tiposProgramas.ts';

/** Contenido de vectores.json. Los .bin van en el mismo orden. */
export interface IndiceVectores {
  modelo: string;
  dimensiones: number;
  fecha: string;
  programas: [id: string, actividades: number][];
}

export interface VectorPrograma {
  valores: Int8Array;
  norma: number;
  /** Un vector de bits por actividad */
  actividades: Uint8Array[];
}

export interface Vectores {
  dimensiones: number;
  porId: Map<string, VectorPrograma>;
}

/** Separa los archivos por programa. Lanza un Error si no corresponden entre sí. */
export function armarVectores(
  { dimensiones, programas }: IndiceVectores,
  deProgramas: ArrayBuffer,
  deActividades: ArrayBuffer,
): Vectores {
  if (!dimensiones || deProgramas.byteLength !== programas.length * dimensiones) {
    throw new Error('Los vectores de los programas no están completos');
  }
  const bytes = dimensiones / 8;
  const total = programas.reduce((suma, [, cuantas]) => suma + cuantas, 0);
  const sirvenActividades = deActividades.byteLength === total * bytes;

  let actividad = 0;
  const porId = new Map(
    programas.map(([id, cuantas], i): [string, VectorPrograma] => {
      const valores = new Int8Array(deProgramas, i * dimensiones, dimensiones);
      const actividades: Uint8Array[] = [];
      for (let j = 0; sirvenActividades && j < cuantas; j++) {
        actividades.push(new Uint8Array(deActividades, actividad++ * bytes, bytes));
      }
      return [id, { valores, norma: normaDe(valores), actividades }];
    }),
  );
  return { dimensiones, porId };
}

type Numeros = ArrayLike<number>;

function producto(a: Numeros, b: Numeros): number {
  let suma = 0;
  for (let i = 0; i < a.length; i++) suma += a[i] * b[i];
  return suma;
}
export const normaDe = (v: Numeros) => Math.sqrt(producto(v, v));

/** Similitud coseno, de -1 a 1. La norma del programa ya viene calculada. */
export const similitud = (consulta: Numeros, normaConsulta: number, { valores, norma }: VectorPrograma) =>
  producto(consulta, valores) / (normaConsulta * norma || 1);

/** 1 si el número es mayor que 0, con el primero en el bit más alto, como los guarda vectores.py. */
export function aBits(vector: Numeros): Uint8Array {
  const bits = new Uint8Array(vector.length / 8);
  for (let i = 0; i < vector.length; i++) if (vector[i] > 0) bits[i >> 3] |= 128 >> (i & 7);
  return bits;
}

/** En cuántos bits difieren (distancia de Hamming): menos es más parecido. */
export function bitsDistintos(a: Uint8Array, b: Uint8Array): number {
  let distintos = 0;
  for (let i = 0; i < a.length; i++) {
    for (let resto = a[i] ^ b[i]; resto; resto &= resto - 1) distintos++;
  }
  return distintos;
}

const llave = (p: Programa) => sinAcentos(`${p.nombre}|${p.dependencia}`);

/** Los más similares a un programa, sin repetir nombre y dependencia. Vacío si no hay vectores. */
export function parecidosA(programa: Programa, programas: Programa[], vectores: Vectores, cuantos = 3): Programa[] {
  const propio = vectores.porId.get(programa.id);
  if (!propio) return [];
  const vistos = new Set([llave(programa)]);
  return programas
    .flatMap((p) => {
      const vector = vectores.porId.get(p.id);
      return vector ? [{ p, parecido: similitud(propio.valores, propio.norma, vector) }] : [];
    })
    .sort((a, b) => b.parecido - a.parecido)
    .filter(({ p }) => !vistos.has(llave(p)) && vistos.add(llave(p)))
    .slice(0, cuantos)
    .map(({ p }) => p);
}
