// Programas guardados en este navegador. Su clave es distinta de las de los horarios (almacen.ts).
const CLAVE = 'sada_programas_guardados';

export function leerGuardados(): string[] {
  try {
    const dato: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(dato) ? dato.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Devuelve false si el navegador no deja guardar. */
export function escribirGuardados(ids: string[]): boolean {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}
