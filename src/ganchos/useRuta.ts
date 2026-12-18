import { useMemo, useSyncExternalStore } from 'react';

// Direcciones: #/programas y #/programas/757863. Cualquier otra es el generador de horarios.
const PROGRAMAS = '#/programas';

export interface Ruta {
  enProgramas: boolean;
  /** Programa abierto */
  id: string | null;
}

/** Se guarda en el historial para saber cuánto retroceder sin salirse de la página. */
interface Paso {
  /** Pasos que hay hasta la portada */
  aPortada?: number;
  /** El paso anterior es la lista */
  aLista?: boolean;
}

const pasoActual = (): Paso => (history.state as Paso | null) ?? {};

function cambiar(direccion: string, paso: Paso, reemplazar = false) {
  // Conserva lo que haya antes del #, como ?envios.
  const url = location.pathname + location.search + direccion;
  if (reemplazar) history.replaceState(paso, '', url);
  else history.pushState(paso, '', url);
  window.dispatchEvent(new HashChangeEvent('hashchange')); // pushState no avisa por su cuenta
}

export function irAProgramas() {
  cambiar(PROGRAMAS, { aPortada: 1 });
}

export function irAPortada() {
  const { aPortada } = pasoActual();
  if (aPortada) history.go(-aPortada);
  else cambiar('', {}, true);
}

/** `conRegreso`: el botón Atrás vuelve a la lista. En computadora se ven juntos y no hace falta. */
export function abrirPrograma(id: string, conRegreso: boolean) {
  const { aPortada, aLista } = pasoActual();
  if (conRegreso) cambiar(`${PROGRAMAS}/${id}`, { aPortada: aPortada && aPortada + 1, aLista: true });
  else cambiar(`${PROGRAMAS}/${id}`, { aPortada, aLista }, true);
}

export function cerrarPrograma() {
  const { aPortada, aLista } = pasoActual();
  if (aLista) history.back();
  else cambiar(PROGRAMAS, { aPortada }, true);
}

function suscribir(avisar: () => void) {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
}

export function useRuta(): Ruta {
  const hash = useSyncExternalStore(suscribir, () => location.hash);
  return useMemo(() => {
    const partes = hash.match(/^#\/programas(?:\/([^/]*))?\/?$/);
    return { enProgramas: partes !== null, id: partes?.[1] || null };
  }, [hash]);
}
