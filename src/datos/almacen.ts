// Guardado en el navegador. Usa las mismas claves que la versión anterior.
import { completarColores } from '../logica/colores.ts';
import { estadoInicial } from '../logica/estado.ts';
import { PERIODO } from './config.ts';
import type { Actividad, AvisosCarga, Bolsa, Colores, Curso, EstadoAlumno, HorarioGuardado } from '../tipos.ts';

const CLAVES = {
  horarios: 'unam_schedules_v3',
  activo: 'unam_active_id_v3',
  bolsa: 'unam_b_v3',
  colores: 'unam_colors_v3',
  // Nuevas
  semestre: 'unam_semester_v3',
  actividades: 'unam_activities_v3',
  periodo: 'unam_period_v3',
};

// La versión anterior no guardaba el periodo; todo lo suyo es de este.
const PERIODO_ANTERIOR = '2026-2';

const esObjeto = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x);

/** Lo guardado puede estar dañado: solo se acepta si pasa la revisión. */
function leerJSON<T, R>(clave: string, esValido: (dato: unknown) => dato is T, respaldo: R): T | R {
  try {
    const dato: unknown = JSON.parse(localStorage.getItem(clave) ?? 'null');
    return esValido(dato) ? dato : respaldo;
  } catch {
    return respaldo;
  }
}

export function guardarEstado(estado: EstadoAlumno): boolean {
  try {
    localStorage.setItem(CLAVES.horarios, JSON.stringify(estado.horarios));
    localStorage.setItem(CLAVES.activo, estado.activo);
    localStorage.setItem(CLAVES.bolsa, JSON.stringify(estado.bolsa));
    localStorage.setItem(CLAVES.colores, JSON.stringify(estado.colores));
    localStorage.setItem(CLAVES.semestre, estado.semestre);
    localStorage.setItem(CLAVES.actividades, JSON.stringify(estado.actividades));
    localStorage.setItem(CLAVES.periodo, PERIODO);
    return true;
  } catch {
    return false; // almacenamiento lleno o bloqueado
  }
}

const sonHorarios = (h: unknown): h is Record<string, HorarioGuardado> =>
  esObjeto(h) &&
  Object.keys(h).length > 0 &&
  Object.values(h).every((x) => esObjeto(x) && Array.isArray(x.cursos));

const esBolsa = (b: unknown): b is Bolsa => esObjeto(b) && Object.values(b).every(Array.isArray);
const sonColores = (c: unknown): c is Colores => esObjeto(c);
const sonActividades = (a: unknown): a is Actividad[] => Array.isArray(a);

/** Antes cada modo tenía sus actividades; ahora son las mismas y podrían venir dos veces. */
const sinRepetir = (actividades: Actividad[]): Actividad[] => [
  ...new Map(actividades.map((a) => [JSON.stringify([a.asignatura, a.sesiones]), a])).values(),
];

/** Lee lo guardado y lo pone al día con la oferta actual. */
export function cargarEstado(
  oferta: Curso[],
  periodo = PERIODO,
): { estado: EstadoAlumno; avisos: AvisosCarga } {
  const base = estadoInicial();
  const avisos: AvisosCarga = { otroPeriodo: false, quitadas: [], actualizadas: [] };

  const horarios = leerJSON(CLAVES.horarios, sonHorarios, null);
  if (!horarios) return { estado: base, avisos };

  let periodoGuardado: string | null = null;
  let activo: string | null = null;
  let semestre = '';
  try {
    periodoGuardado = localStorage.getItem(CLAVES.periodo);
    activo = localStorage.getItem(CLAVES.activo);
    semestre = localStorage.getItem(CLAVES.semestre) || '';
  } catch {
    // sin acceso: se usan los valores de arriba
  }

  const bolsa: Bolsa = leerJSON(CLAVES.bolsa, esBolsa, {});

  // Un horario de otro semestre ya no sirve: los mismos grupos tienen otros profesores y horas.
  if ((periodoGuardado || PERIODO_ANTERIOR) !== periodo) {
    avisos.otroPeriodo =
      Object.values(horarios).some((h) => h.cursos.length) || Object.keys(bolsa).length > 0;
    return { estado: base, avisos };
  }

  const llave = (c: Curso) => `${c.semestre}-${c.asignatura}-${c.grupo}`;
  const vigentes = new Map(oferta.map((c) => [llave(c), c]));
  const alDia = (cursos: Curso[]): Curso[] =>
    cursos.flatMap((guardado) => {
      const vigente = vigentes.get(llave(guardado));
      const nombre = `${guardado.asignatura} (${guardado.grupo})`;
      if (!vigente) {
        // Al transferir desde el modo automático, la actividad extra queda entre los cursos.
        if (guardado.esActividad) return [guardado];
        avisos.quitadas.push(nombre);
        return [];
      }
      if (
        vigente.profesor !== guardado.profesor ||
        JSON.stringify(vigente.sesiones) !== JSON.stringify(guardado.sesiones)
      ) {
        avisos.actualizadas.push(nombre);
      }
      return [vigente];
    });

  const estado: EstadoAlumno = {
    ...base,
    semestre,
    horarios: Object.fromEntries(
      Object.entries(horarios).map(([id, h]) => [
        id,
        { nombre: String(h.nombre || 'Mi Horario'), cursos: alDia(h.cursos) },
      ]),
    ),
    activo: activo && horarios[activo] ? activo : Object.keys(horarios)[0],
    bolsa: Object.fromEntries(
      Object.entries(bolsa)
        .map(([materia, grupos]): [string, Curso[]] => [materia, alDia(grupos)])
        .filter(([, grupos]) => grupos.length),
    ),
    actividades: sinRepetir(leerJSON(CLAVES.actividades, sonActividades, [])),
  };
  estado.colores = completarColores(
    leerJSON(CLAVES.colores, sonColores, {}),
    Object.values(estado.horarios).flatMap((h) => h.cursos),
  );
  avisos.quitadas = [...new Set(avisos.quitadas)];
  avisos.actualizadas = [...new Set(avisos.actualizadas)];
  return { estado, avisos };
}
