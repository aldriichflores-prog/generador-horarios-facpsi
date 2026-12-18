/** Convierte "HH:MM" a minutos desde las 00:00. */
export function convertirMinutos(hora: string | undefined): number {
  if (!hora || typeof hora !== 'string') return 0;
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

/** Convierte minutos a "HH:MM". */
export function minutosAHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Día en mayúsculas y sin acentos, para comparar. */
export function normalizarDia(dia: string): string {
  return String(dia || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
