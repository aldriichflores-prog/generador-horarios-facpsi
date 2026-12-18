// Pide al Worker de Cloudflare (sada-buscador) el vector de lo que se escribió.
import { URL_BUSCADOR } from './config.ts';

const ESPERA_MAXIMA = 4000; // ms

/** Vectores de las búsquedas de esta visita. Solo viven en memoria. */
const conocidos = new Map<string, number[]>();

export const hayBuscador = URL_BUSCADOR !== '';

export async function vectorDe(texto: string): Promise<number[]> {
  const conocido = conocidos.get(texto);
  if (conocido) return conocido;

  const respuesta = await fetch(URL_BUSCADOR, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
    signal: AbortSignal.timeout(ESPERA_MAXIMA),
  });
  if (!respuesta.ok) throw new Error(`El buscador respondió ${respuesta.status}`);
  const { vector } = await respuesta.json();
  if (!Array.isArray(vector) || !vector.every(Number.isFinite)) throw new Error('El buscador no devolvió un vector');
  conocidos.set(texto, vector);
  return vector;
}
