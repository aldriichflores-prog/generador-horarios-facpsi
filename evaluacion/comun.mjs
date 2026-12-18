// Lo que comparten preparar.mjs y resultados.mjs.
import { readFileSync } from 'node:fs';

/** Cuántos resultados de cada versión se califican */
export const PRIMEROS = 5;

/** peso null: la búsqueda solo por palabras */
export const VERSIONES = [
  { clave: 'palabras', nombre: 'Solo palabras', peso: null },
  { clave: 'peso-0', nombre: 'Significado, peso 0', peso: 0 },
  { clave: 'peso-1.5', nombre: 'Significado, peso 1.5', peso: 1.5 },
  { clave: 'peso-3', nombre: 'Significado, peso 3 (actual)', peso: 3 },
  { clave: 'peso-6', nombre: 'Significado, peso 6', peso: 6 },
];
export const ACTUAL = 'peso-3';

export const ruta = (nombre) => new URL(nombre, import.meta.url);
export const leerJSON = (nombre) => JSON.parse(readFileSync(ruta(nombre), 'utf8'));

/** Una búsqueda por renglón, sin vacías ni repetidas. */
export const leerBusquedas = () => [
  ...new Set(
    readFileSync(ruta('busquedas.txt'), 'utf8')
      .replace(/^﻿/, '')
      .split(/\r?\n/)
      .map((b) => b.trim())
      .filter(Boolean),
  ),
];

/** Problema que se le explica a quien corre el comando. */
export class ErrorEvaluacion extends Error {}

export async function correr(tarea) {
  try {
    await tarea();
  } catch (e) {
    if (!(e instanceof ErrorEvaluacion)) throw e;
    console.error(`\nERROR: ${e.message}`);
    process.exitCode = 1;
  }
}
