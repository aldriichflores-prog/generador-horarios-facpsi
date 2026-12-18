// Decisión del alumno sobre el registro de datos: "si", "no" o null (aún no decide).
// Si cambia el texto del aviso, subir la versión para volver a preguntar.
import type { Decision } from '../tipos.ts';

export const VERSION_AVISO = 2;
const CLAVE = 'sada_consentimiento';

export function leerConsentimiento(): Decision | null {
  try {
    const dato = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    return dato?.version === VERSION_AVISO ? dato.decision : null;
  } catch {
    return null;
  }
}

export function guardarConsentimiento(decision: Decision) {
  try {
    localStorage.setItem(
      CLAVE,
      JSON.stringify({ decision, version: VERSION_AVISO, fecha: new Date().toISOString() }),
    );
    if (decision === 'no') {
      localStorage.removeItem('sada_visitor_id');
      localStorage.removeItem('sada_fingerprint');
    }
  } catch {
    // sin almacenamiento, se volverá a preguntar en la próxima visita
  }
}
