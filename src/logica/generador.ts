import { hayChoqueEnCombinacion } from './choques.ts';
import type { Bolsa, Corrida, Curso, Progreso, Resultado } from '../tipos.ts';

export const MAX_RESULTADOS = 5000;
/** Arriba de este número conviene pedir confirmación antes de generar. */
export const AVISO_POSIBILIDADES = 2000000;

export const ACA_TEORIA = 'APRENDIZAJE Y CONDUCTA ADAPTAT. III';
export const ACA_PRACTICA = 'APRENDIZAJE Y CONDUCTA ADAPTAT. III (PRACTICA)';

interface OpcionesGenerador {
  /** Actividades extra del modo automático */
  actividades?: Curso[];
  alAvanzar?: (progreso: Progreso) => void;
  /** Para cancelar */
  senal?: AbortSignal;
}

/** Materia que, al quitarla, desbloquea horarios. */
export interface Conflicto {
  ignorada: string;
  validas: number;
  avgCreditos: number;
  maxCreditos: number;
}

/** En ACA III, el grupo de práctica debe aparecer en las observaciones del de teoría. */
export function respetaParACA(cursos: Curso[]): boolean {
  const teoria = cursos.find((c) => c.asignatura === ACA_TEORIA);
  const practica = cursos.find((c) => c.asignatura === ACA_PRACTICA);
  return !(teoria && practica) || teoria.observaciones.includes(practica.grupo);
}

/** Horas libres entre clases, sumando todos los días. */
export function calcularHuecos(cursos: Curso[]): number {
  const agenda: Record<string, [number, number][]> = {};
  cursos.forEach((c) =>
    c.sesiones.forEach((s) => {
      (agenda[s.dia] ||= []).push([s.min_inicio, s.min_fin]);
    }),
  );
  let minutos = 0;
  Object.values(agenda).forEach((bloques) => {
    bloques.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < bloques.length - 1; i++) {
      minutos += Math.max(0, bloques[i + 1][0] - bloques[i][1]);
    }
  });
  return Math.round(minutos / 60);
}

export function contarPosibilidades(bolsa: Bolsa): number {
  return Object.values(bolsa).reduce((total, grupos) => total * grupos.length, 1);
}

/** Recorre todas las combinaciones; la última lista es la que avanza más rápido. */
function* recorrerCombinaciones(listas: Curso[][]): Generator<Curso[]> {
  const indices = new Array<number>(listas.length).fill(0);
  while (true) {
    yield listas.map((lista, i) => lista[indices[i]]);
    let i = listas.length - 1;
    while (i >= 0 && ++indices[i] >= listas[i].length) indices[i--] = 0;
    if (i < 0) return;
  }
}

/**
 * Genera los horarios sin traslapes (hasta MAX_RESULTADOS).
 * Pausa cada tanto para que la pantalla no se congele.
 */
export async function generarCombinaciones(
  bolsa: Bolsa,
  { actividades = [], alAvanzar, senal }: OpcionesGenerador = {},
): Promise<Corrida> {
  const listas = Object.values(bolsa);
  if (!listas.length) throw new Error('Agrega materias primero.');
  Object.entries(bolsa).forEach(([nombre, grupos]) => {
    if (!grupos?.length) {
      throw new Error(`La materia "${nombre}" está en tu lista pero no tiene grupos seleccionados.`);
    }
  });

  const totalPosibilidades = contarPosibilidades(bolsa);
  const resultados: Resultado[] = [];
  // Dos relojes separados: en la versión original, el de la pausa pisaba el tiempo total.
  const inicio = performance.now();
  let ultimaPausa = inicio;
  let procesadas = 0;
  const terminar = (cancelado: boolean): Corrida => ({
    resultados: cancelado ? [] : resultados,
    totalPosibilidades,
    tiempoMs: Math.round(performance.now() - inicio),
    cancelado,
  });

  for (const combinacion of recorrerCombinaciones(listas)) {
    if (senal?.aborted) return terminar(true);

    if (!hayChoqueEnCombinacion(combinacion, actividades) && respetaParACA(combinacion)) {
      const cursos = [...combinacion, ...actividades];
      resultados.push({
        cursos,
        creditos: cursos.reduce((suma, c) => suma + c.creditos, 0),
        dias: new Set(cursos.flatMap((c) => c.sesiones.map((s) => s.dia))).size,
        huecos: calcularHuecos(cursos),
      });
    }

    procesadas++;
    if (procesadas % 500 === 0 && performance.now() - ultimaPausa > 100) {
      alAvanzar?.({
        porcentaje: Math.min(100, Math.round((procesadas / totalPosibilidades) * 100)),
        validas: resultados.length,
      });
      await new Promise((r) => setTimeout(r, 0)); // deja respirar a la pantalla
      ultimaPausa = performance.now();
    }

    if (resultados.length >= MAX_RESULTADOS) break;
  }

  return terminar(false);
}

/** Muestra rápida: se detiene con 100 válidas o 2000 revisadas. */
function simular(listas: Curso[][], actividades: Curso[]) {
  let validas = 0;
  let sumaCreditos = 0;
  let maxCreditos = 0;
  let revisadas = 0;
  for (const combinacion of recorrerCombinaciones(listas)) {
    if (!hayChoqueEnCombinacion(combinacion, actividades) && respetaParACA(combinacion)) {
      const creditos = combinacion.reduce((suma, c) => suma + c.creditos, 0);
      validas++;
      sumaCreditos += creditos;
      maxCreditos = Math.max(maxCreditos, creditos);
    }
    revisadas++;
    if (validas >= 100 || revisadas >= 2000) break;
  }
  return {
    validas,
    avgCreditos: validas ? Math.round(sumaCreditos / validas) : 0,
    maxCreditos,
  };
}

/** Cuando no hay resultados: qué materia, al quitarla, desbloquea horarios. */
export function analizarConflictos(bolsa: Bolsa, actividades: Curso[] = []): Conflicto[] {
  const nombres = Object.keys(bolsa);
  return nombres
    .map((ignorada) => {
      const listas = nombres.filter((n) => n !== ignorada).map((n) => bolsa[n]);
      return { ignorada, ...simular(listas, actividades) };
    })
    .filter((r) => r.validas > 0)
    .sort((a, b) => b.validas - a.validas);
}
