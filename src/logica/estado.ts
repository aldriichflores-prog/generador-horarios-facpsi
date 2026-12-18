// Estado del alumno. Todo son funciones puras: reciben un estado y devuelven otro.
import { esActividad } from './actividades.ts';
import { completarColores } from './colores.ts';
import type { Actividad, Curso, EstadoAlumno, Id, PasoManual } from '../tipos.ts';

export function estadoInicial(): EstadoAlumno {
  return {
    semestre: '',
    horarios: { default: { nombre: 'Mi Horario 1', cursos: [] } },
    activo: 'default',
    bolsa: {},
    colores: {},
    actividades: [],
    historial: [],
    futuro: [],
    modificado: false,
  };
}

export const cursosActivos = (estado: EstadoAlumno): Curso[] => estado.horarios[estado.activo].cursos;

/** Todo lo que el alumno puede hacer con sus horarios. */
export type Accion =
  | { tipo: 'semestre'; semestre: string }
  | { tipo: 'alternarCurso'; curso: Curso }
  | { tipo: 'resolverTraslape'; curso: Curso; conflictos: Curso[] }
  | { tipo: 'transferir'; horario: Curso[] }
  | { tipo: 'limpiarHorario' }
  | { tipo: 'deshacer' }
  | { tipo: 'rehacer' }
  | { tipo: 'crearHorario'; id: string }
  | { tipo: 'activarHorario'; id: string }
  | { tipo: 'renombrarHorario'; nombre: string }
  | { tipo: 'eliminarHorario' }
  | { tipo: 'alternarCandidato'; curso: Curso }
  | { tipo: 'quitarDeBolsa'; asignatura: string }
  | { tipo: 'vaciarBolsa' }
  | { tipo: 'agregarActividad'; actividad: Actividad }
  | { tipo: 'quitarActividad'; id: Id }
  | { tipo: 'borrarTodo' };

/** Cambia el horario del modo manual. Las actividades extra son las mismas en los dos modos. */
function conHorario(estado: EstadoAlumno, { cursos, actividades }: PasoManual): EstadoAlumno {
  return {
    ...estado,
    modificado: true,
    horarios: { ...estado.horarios, [estado.activo]: { ...estado.horarios[estado.activo], cursos } },
    actividades,
    colores: completarColores(estado.colores, cursos),
  };
}

const horarioManual = (estado: EstadoAlumno): PasoManual => ({
  cursos: cursosActivos(estado),
  actividades: estado.actividades,
});

/** Igual que conHorario, pero guarda el paso anterior para poder deshacer. */
function conHistorial(estado: EstadoAlumno, cambios: Partial<PasoManual>): EstadoAlumno {
  const anterior = horarioManual(estado);
  return {
    ...conHorario(estado, { ...anterior, ...cambios }),
    historial: [...estado.historial, anterior],
    futuro: [],
  };
}

const sinHistorial = (estado: EstadoAlumno): EstadoAlumno => ({ ...estado, historial: [], futuro: [] });

export function reductor(estado: EstadoAlumno, accion: Accion): EstadoAlumno {
  const cursos = cursosActivos(estado);

  switch (accion.tipo) {
    case 'semestre':
      return { ...estado, semestre: accion.semestre };

    // Quita el grupo si ya estaba; si no, lo agrega en lugar de otro grupo de la misma materia.
    case 'alternarCurso': {
      const { curso } = accion;
      const yaEsta = cursos.some((c) => c.id_unico === curso.id_unico);
      return conHistorial(estado, {
        cursos: yaEsta
          ? cursos.filter((c) => c.id_unico !== curso.id_unico)
          : [...cursos.filter((c) => c.asignatura !== curso.asignatura), curso],
      });
    }

    // Agrega un grupo que se traslapa y quita todo lo que choca con él.
    case 'resolverTraslape': {
      const { curso, conflictos } = accion;
      const quitar = new Set(conflictos.map((c) => c.id_unico));
      return conHistorial(estado, {
        cursos: [
          ...cursos.filter((c) => !quitar.has(c.id_unico) && c.asignatura !== curso.asignatura),
          curso,
        ],
        actividades: estado.actividades.filter((a) => !quitar.has(a.id_unico)),
      });
    }

    // Sustituye el horario manual por un resultado del modo automático.
    case 'transferir':
      return conHistorial(estado, {
        cursos: accion.horario.filter((c) => !esActividad(c)),
        actividades: accion.horario.filter(esActividad),
      });

    case 'limpiarHorario':
      return conHistorial(estado, { cursos: [], actividades: [] });

    case 'deshacer': {
      const anterior = estado.historial.at(-1);
      if (!anterior) return estado;
      return {
        ...conHorario(estado, anterior),
        historial: estado.historial.slice(0, -1),
        futuro: [...estado.futuro, horarioManual(estado)],
      };
    }

    case 'rehacer': {
      const siguiente = estado.futuro.at(-1);
      if (!siguiente) return estado;
      return {
        ...conHorario(estado, siguiente),
        historial: [...estado.historial, horarioManual(estado)],
        futuro: estado.futuro.slice(0, -1),
      };
    }

    case 'crearHorario': {
      const nombre = `Nuevo Horario ${Object.keys(estado.horarios).length + 1}`;
      return sinHistorial({
        ...estado,
        activo: accion.id,
        horarios: { ...estado.horarios, [accion.id]: { nombre, cursos: [] } },
      });
    }

    case 'activarHorario':
      return estado.horarios[accion.id] ? sinHistorial({ ...estado, activo: accion.id }) : estado;

    case 'renombrarHorario': {
      const nombre = accion.nombre.trim();
      if (!nombre) return estado;
      return {
        ...estado,
        horarios: { ...estado.horarios, [estado.activo]: { nombre, cursos } },
      };
    }

    case 'eliminarHorario': {
      if (Object.keys(estado.horarios).length <= 1) return estado;
      const { [estado.activo]: _eliminado, ...horarios } = estado.horarios;
      return sinHistorial({ ...estado, horarios, activo: Object.keys(horarios)[0] });
    }

    case 'alternarCandidato': {
      const { curso } = accion;
      const grupos = estado.bolsa[curso.asignatura] || [];
      const nuevos = grupos.some((c) => c.id_unico === curso.id_unico)
        ? grupos.filter((c) => c.id_unico !== curso.id_unico)
        : [...grupos, curso];
      const bolsa = { ...estado.bolsa, [curso.asignatura]: nuevos };
      if (!nuevos.length) delete bolsa[curso.asignatura];
      return { ...estado, bolsa };
    }

    case 'quitarDeBolsa': {
      const { [accion.asignatura]: _quitada, ...bolsa } = estado.bolsa;
      return { ...estado, bolsa };
    }

    case 'vaciarBolsa':
      return { ...estado, bolsa: {} };

    case 'agregarActividad':
      return conHistorial(estado, { actividades: [...estado.actividades, accion.actividad] });

    case 'quitarActividad':
      return conHistorial(estado, {
        actividades: estado.actividades.filter((a) => a.id_unico !== accion.id),
      });

    case 'borrarTodo':
      return { ...estadoInicial(), semestre: estado.semestre };
  }
}
