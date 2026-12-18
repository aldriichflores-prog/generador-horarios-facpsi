import { agruparOferta } from '../logica/oferta.ts';
import type { Curso } from '../tipos.ts';

/** Descarga el JSON de horarios y lo devuelve agrupado. */
export async function cargarOferta(): Promise<Curso[]> {
  const respuesta = await fetch(`${import.meta.env.BASE_URL}Horarios_Todos_UNAM.json`);
  if (!respuesta.ok) throw new Error(`No se pudo cargar la oferta (${respuesta.status})`);
  return agruparOferta(await respuesta.json());
}
