import type { DatosProgramas, MetaProgramas, Programa } from '../tiposProgramas.ts';

async function leer<T>(archivo: string): Promise<T> {
  const respuesta = await fetch(`${import.meta.env.BASE_URL}programas/${archivo}`);
  if (!respuesta.ok) throw new Error(`No se pudo cargar ${archivo} (${respuesta.status})`);
  return respuesta.json();
}

let descarga: Promise<DatosProgramas> | null = null;

/** Descarga los programas una sola vez por visita. Si falla, la siguiente llamada lo intenta de nuevo. */
export function cargarProgramas(): Promise<DatosProgramas> {
  descarga ??= Promise.all([leer<Programa[]>('programas.json'), leer<MetaProgramas>('meta.json')])
    .then(([programas, meta]) => ({
      programas: programas.sort((a, b) => b.disponibles - a.disponibles),
      meta,
    }))
    .catch((e) => {
      descarga = null;
      throw e;
    });
  return descarga;
}
