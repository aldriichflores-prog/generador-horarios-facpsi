// Forma de los datos que comparten la lógica, el guardado y las pantallas.

export type Id = string | number;
export type Modo = 'manual' | 'auto';
export type Sistema = 'escolarizado' | 'sua';
/** Id del curso → color en hexadecimal. */
export type Colores = Record<string, string>;

/** Una clase en un día de la semana. */
export interface Sesion {
  dia: string;
  /** "HH:MM" */
  inicio: string;
  fin: string;
  /** Minutos desde las 00:00 */
  min_inicio: number;
  min_fin: number;
}

/** Un grupo de una materia, con su profesor y sus sesiones. */
export interface Curso {
  id_unico: Id;
  semestre: number;
  asignatura: string;
  profesor: string;
  grupo: string;
  creditos: number;
  observaciones: string;
  clave: string | number;
  area: string;
  sesiones: Sesion[];
  esActividad?: boolean;
}

/** Actividad extra del alumno. Se trata como un curso sin créditos para detectar traslapes. */
export interface Actividad extends Curso {
  esActividad: true;
}

/** Renglón de Horarios_Todos_UNAM.json: una sesión de un grupo. */
export interface FilaOferta {
  id_unico?: Id | null;
  semestre?: number | string;
  asignatura?: string;
  profesor?: string;
  grupo?: number | string;
  creditos?: number | string;
  observaciones?: string;
  clave?: number | string;
  area?: string;
  dia?: string;
  hora_inicio?: string;
  hora_fin?: string;
}

/** Grupos candidatos del modo automático: { "MATERIA": [grupo, ...] } */
export type Bolsa = Record<string, Curso[]>;

export interface HorarioGuardado {
  nombre: string;
  cursos: Curso[];
}

/** Lo que se puede deshacer en el modo manual. */
export interface PasoManual {
  cursos: Curso[];
  actividades: Actividad[];
}

/** Todo lo que el alumno ha elegido. */
export interface EstadoAlumno {
  semestre: string;
  horarios: Record<string, HorarioGuardado>;
  activo: string;
  bolsa: Bolsa;
  colores: Colores;
  actividades: Actividad[];
  historial: PasoManual[];
  futuro: PasoManual[];
  /** Solo se envía a analíticas lo que el alumno movió en esta visita. */
  modificado: boolean;
}

/** Un horario generado por el modo automático. */
export interface Resultado {
  cursos: Curso[];
  creditos: number;
  dias: number;
  huecos: number;
}

export interface Corrida {
  resultados: Resultado[];
  totalPosibilidades: number;
  tiempoMs: number;
  cancelado: boolean;
}

export interface Progreso {
  porcentaje: number;
  validas: number;
}

export type CriterioOrden = 'materia' | 'profesor' | 'grupo' | 'horas' | 'cronologico';

export interface Filtros {
  orden: 'dias' | 'creditos' | 'huecos';
  turno: '' | 'matutino' | 'vespertino';
  diasLibres: string[];
  profesores: string[];
}

export type Formato = 'pdf' | 'png' | 'excel' | 'csv';
export type Decision = 'si' | 'no';

export interface AvisosCarga {
  otroPeriodo: boolean;
  quitadas: string[];
  actualizadas: string[];
}
