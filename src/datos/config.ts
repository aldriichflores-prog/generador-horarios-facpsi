/** Semestre de la oferta en public/Horarios_Todos_UNAM.json. Cambiarlo al actualizar el JSON. */
export const PERIODO = '2026-2';

/** Solo desde este dominio se envían datos reales. En tu computadora las analíticas son simuladas. */
export const DOMINIO_REAL = 'aldriichflores-prog.github.io';

/** Se registra en cada sesión para separar estos datos de los de la versión anterior. */
export const VERSION_APP = 'react-2';

/**
 * Dirección del Worker de sada-buscador, como "https://sada-buscador.EJEMPLO.workers.dev".
 * Vacía: los programas se buscan solo por palabras.
 */
export const URL_BUSCADOR: string = 'https://sada-buscador.aldriichflores.workers.dev';

export const SUPABASE_URL = 'https://qxfsjplcehcjqmsquahz.supabase.co';
// Llave pública (rol anon): puede ir en el navegador; los permisos los pone RLS.
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF4ZnNqcGxjZWhjanFtc3F1YWh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3NjcxNjUsImV4cCI6MjA4OTM0MzE2NX0.cDI-yLHUfATuUccJFbWDcaQntune2k337guQo-MFXaM';
