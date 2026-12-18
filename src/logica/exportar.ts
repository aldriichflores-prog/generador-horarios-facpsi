import { minutosAHora, normalizarDia } from './tiempo.ts';
import type { Curso } from '../tipos.ts';

export const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'];

/** { LUNES: "07:00-08:30", ... } con null en los días sin clase. */
export function horasPorDia(curso: Curso): Record<string, string | null> {
  const dias: Record<string, string | null> = Object.fromEntries(DIAS.map((d) => [d, null]));
  curso.sesiones.forEach((s) => {
    const dia = normalizarDia(s.dia);
    if (dia in dias) dias[dia] = `${s.inicio}-${s.fin}`;
  });
  return dias;
}

/** Rango de la cuadrícula: de 7:00 a 21:00, o más amplio si alguna sesión lo necesita. */
export function rangoDeHoras(cursos: Curso[]) {
  const sesiones = cursos.flatMap((c) => c.sesiones);
  return {
    desde: Math.min(420, ...sesiones.map((s) => Math.floor(s.min_inicio / 30) * 30)),
    hasta: Math.max(1260, ...sesiones.map((s) => Math.ceil(s.min_fin / 30) * 30)),
  };
}

export function horarioACSV(cursos: Curso[]): string {
  const sinComas = (t: string) => String(t || '').replace(/[,\n]/g, ' ');
  const filas = cursos.map((c) =>
    [
      c.asignatura.replace(/,/g, ''), c.clave, c.grupo, c.profesor.replace(/,/g, ''),
      ...Object.values(horasPorDia(c)).map((h) => h || ''),
      c.creditos, sinComas(c.observaciones),
    ].join(','),
  );
  return [
    'Materia,Clave,Grupo,Profesor,Lunes,Martes,Miercoles,Jueves,Viernes,Sabado,Creditos,Observaciones',
    ...filas,
    '',
  ].join('\n');
}

/** Horario semanal en celdas, para Excel: { filas, bloques: [{ fila, columna, alto, texto }] } */
export function horarioACuadricula(cursos: Curso[]) {
  const { desde, hasta } = rangoDeHoras(cursos);
  const filas: string[] = [];
  for (let m = desde; m < hasta; m += 30) filas.push(`${minutosAHora(m)} - ${minutosAHora(m + 30)}`);
  const bloques = cursos.flatMap((c) =>
    c.sesiones
      .filter((s) => DIAS.includes(normalizarDia(s.dia)))
      .map((s) => {
        const fila = Math.floor((s.min_inicio - desde) / 30);
        return {
          fila,
          columna: DIAS.indexOf(normalizarDia(s.dia)),
          alto: Math.ceil((s.min_fin - desde) / 30) - fila,
          texto: `${c.asignatura} (${c.clave})\n(${c.profesor})\nGpo: ${c.grupo}`,
        };
      }),
  );
  return { filas, bloques };
}
