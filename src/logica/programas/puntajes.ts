// Búsqueda por significado, combinada con la de palabras. Solo cálculos: no pide nada ni toca la pantalla.
import { indiceDe, mejoresActividades, raicesDe } from './palabras.ts';
import { aBits, bitsDistintos, normaDe, similitud, type Vectores } from './vectores.ts';
import type { Programa, ResultadoBusqueda } from '../../tiposProgramas.ts';

/** Cuánto valen las palabras frente al significado. Está probado con los 958 programas. */
const PESO_PALABRAS = 3;
const MAXIMO_RESULTADOS = 150;
/** Los primeros; el resto va bajo "También podrían interesarte". */
const CERCANOS = 12;

const EN_NOMBRE = 1;
const EN_ACTIVIDADES = 0.8;
const EN_RESTO = 0.6; // objetivo o dependencia

/** Puntaje por significado: qué tan por encima del promedio queda cada programa. Sin vector, 0. */
function puntajesSignificado(consulta: number[], programas: Programa[], vectores: Vectores): number[] {
  const norma = normaDe(consulta);
  const similitudes = programas.map((p) => {
    const vector = vectores.porId.get(p.id);
    return vector ? similitud(consulta, norma, vector) : null;
  });
  const validas = similitudes.filter((s) => s !== null);
  const promedio = validas.reduce((suma, s) => suma + s, 0) / validas.length;
  const desviacion = Math.sqrt(validas.reduce((suma, s) => suma + (s - promedio) ** 2, 0) / validas.length);
  return similitudes.map((s) => (s === null ? 0 : (s - promedio) / (desviacion || 1)));
}

/** Puntaje por palabras, de 0 a 1. Las palabras raras pesan más. */
function puntajesPalabras(raices: string[], programas: Programa[]): { puntaje: number; todas: boolean }[] {
  const valores = programas.map((p) => {
    const { nombre, resto, actividades } = indiceDe(p);
    return raices.map((r): number => {
      if (nombre.includes(r)) return EN_NOMBRE;
      if (actividades.some((a) => a.includes(r))) return EN_ACTIVIDADES;
      return resto.includes(r) ? EN_RESTO : 0;
    });
  });
  const pesos = raices.map((_, i) => {
    const conEsaPalabra = valores.filter((v) => v[i] > 0).length;
    return Math.log(1 + programas.length / (1 + conEsaPalabra));
  });
  const pesoTotal = pesos.reduce((suma, p) => suma + p, 0);
  return valores.map((v) => ({
    puntaje: pesoTotal ? v.reduce((suma, valor, i) => suma + valor * pesos[i], 0) / pesoTotal : 0,
    todas: v.length > 0 && v.every((valor) => valor > 0),
  }));
}

/** La actividad con más palabras de la búsqueda. Si empatan o ninguna tiene, la de significado más parecido. */
function actividadDestacada(p: Programa, raices: string[], bits: Uint8Array, vectores: Vectores): number | null {
  const { cuales, cuantas } = mejoresActividades(p, raices);
  if (cuales.length === 1 && cuantas > 0) return cuales[0];
  const deActividades = vectores.porId.get(p.id)?.actividades;
  // Si las actividades cambiaron después de calcular los vectores, ya no corresponden.
  if (!deActividades?.length || deActividades.length !== p.actividades.length) return cuantas ? cuales[0] : null;
  const distancias = new Map(cuales.map((i) => [i, bitsDistintos(bits, deActividades[i])]));
  return cuales.reduce((mejor, i) => (distancias.get(i)! < distancias.get(mejor)! ? i : mejor));
}

/** `consulta` es el vector del texto. Devuelve los mejores, más los que tengan todas las palabras. */
export function buscarPorSignificado(
  texto: string,
  consulta: number[],
  programas: Programa[],
  vectores: Vectores,
  pesoPalabras = PESO_PALABRAS, // solo lo cambia evaluacion/
): ResultadoBusqueda[] {
  const raices = raicesDe(texto);
  const significado = puntajesSignificado(consulta, programas, vectores);
  const palabras = puntajesPalabras(raices, programas);
  const bits = aBits(consulta);
  return programas
    .map((p, i) => ({
      p,
      total: significado[i] + pesoPalabras * palabras[i].puntaje,
      todas: palabras[i].todas,
    }))
    .sort((a, b) => b.total - a.total)
    .filter(({ todas }, lugar) => lugar < MAXIMO_RESULTADOS || todas)
    .map(({ p }, lugar) => ({
      id: p.id,
      actividad: actividadDestacada(p, raices, bits, vectores),
      cercano: lugar < CERCANOS,
    }));
}
