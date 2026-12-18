import { armarVectores, type IndiceVectores, type Vectores } from '../logica/programas/vectores.ts';

async function pedir(archivo: string): Promise<Response> {
  const respuesta = await fetch(`${import.meta.env.BASE_URL}programas/${archivo}`);
  if (!respuesta.ok) throw new Error(`No se pudo cargar ${archivo} (${respuesta.status})`);
  return respuesta;
}

let descarga: Promise<Vectores> | null = null;

/** Descarga los vectores una sola vez por visita. Si falla, la siguiente llamada lo intenta de nuevo. */
export function cargarVectores(): Promise<Vectores> {
  descarga ??= Promise.all([
    pedir('vectores.json').then((r): Promise<IndiceVectores> => r.json()),
    pedir('vectores_programas.bin').then((r) => r.arrayBuffer()),
    pedir('vectores_actividades.bin').then((r) => r.arrayBuffer()),
  ])
    .then(([indice, deProgramas, deActividades]) => armarVectores(indice, deProgramas, deActividades))
    .catch((e) => {
      descarga = null;
      throw e;
    });
  return descarga;
}
