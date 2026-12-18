import { obtenerChoques } from './choques.ts';
import { nombreMateria } from './nombres.ts';
import { convertirMinutos } from './tiempo.ts';
import type { Actividad, Curso } from '../tipos.ts';

export interface DatosActividad {
  nombre: string;
  dias: string[];
  inicio: string;
  fin: string;
}

export const esActividad = (curso: Curso): curso is Actividad => Boolean(curso.esActividad);

/**
 * Crea una actividad extra. Lanza un Error con el mensaje para el alumno si algo falta o choca.
 * @param cursos con los que no debe chocar; en el modo automático va vacío
 */
export function crearActividad(
  { nombre, dias, inicio, fin }: DatosActividad,
  { cursos, actividades }: { cursos: Curso[]; actividades: Actividad[] },
): Actividad {
  const asignatura = nombre.trim();
  if (!asignatura) throw new Error('Escribe un nombre para la actividad.');
  if (!dias.length) throw new Error('Selecciona al menos un día.');
  if (!inicio || !fin) throw new Error('Selecciona hora de inicio y fin.');
  const min_inicio = convertirMinutos(inicio);
  const min_fin = convertirMinutos(fin);
  if (min_inicio >= min_fin) throw new Error('La hora de inicio debe ser antes que la de fin.');

  const actividad: Actividad = {
    id_unico: `act_${Date.now()}`,
    asignatura,
    profesor: 'Actividad Extra',
    grupo: '-',
    creditos: 0,
    clave: '-',
    observaciones: '',
    semestre: 0,
    area: 'EXTRA',
    sesiones: dias.map((dia) => ({ dia, inicio, fin, min_inicio, min_fin })),
    esActividad: true,
  };

  const choques = obtenerChoques(actividad, [...cursos, ...actividades]);
  if (choques.length) {
    throw new Error(
      `Esta actividad se traslapa con: ${choques.map((c) => (c.esActividad ? c.asignatura : nombreMateria(c.asignatura))).join(', ')}. ` +
        'Cambia el día o la hora.',
    );
  }
  return actividad;
}
