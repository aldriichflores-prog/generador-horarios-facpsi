import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { analiticas } from '../datos/analiticas.ts';
import { cargarEstado, guardarEstado } from '../datos/almacen.ts';
import { crearActividad, type DatosActividad } from '../logica/actividades.ts';
import { tieneCreditosIdeales } from '../logica/creditos.ts';
import { cursosActivos, reductor } from '../logica/estado.ts';
import type { Curso, Id, Modo } from '../tipos.ts';

/** Horarios del alumno: los carga, los guarda en cada cambio y registra su uso. */
export function useHorarios(oferta: Curso[]) {
  const [{ estado: inicial, avisos }] = useState(() => cargarEstado(oferta));
  const [estado, despachar] = useReducer(reductor, inicial);
  const [guardado, setGuardado] = useState(true);
  const cursos = cursosActivos(estado);

  useEffect(() => {
    setGuardado(guardarEstado(estado));
  }, [estado]);

  // Copia automática al llegar a los créditos ideales.
  const { modificado, semestre, actividades } = estado;
  useEffect(() => {
    if (modificado && tieneCreditosIdeales(cursos, semestre)) {
      analiticas.guardarHorario({ cursos, actividades, semestre, modo: 'manual', confirmado: false });
    }
  }, [modificado, cursos, actividades, semestre]);

  const actual = useRef(estado);
  useEffect(() => {
    actual.current = estado;
  }, [estado]);

  useEffect(() => {
    const alSalir = () => {
      const e = actual.current;
      analiticas.salir({
        cursos: e.modificado ? cursosActivos(e) : [],
        actividades: e.actividades,
        semestre: e.semestre,
      });
    };
    window.addEventListener('beforeunload', alSalir);
    return () => window.removeEventListener('beforeunload', alSalir);
  }, []);

  const acciones = useMemo(() => {
    const leer = () => actual.current;
    return {
      /** Entrar desde la portada. Conserva lo guardado. */
      entrar(nuevo: string) {
        analiticas.entrar(nuevo);
        despachar({ tipo: 'semestre', semestre: nuevo });
      },
      cambiarSemestre(nuevo: string) {
        analiticas.cambiarSemestre(nuevo);
        despachar({ tipo: 'semestre', semestre: nuevo });
      },

      alternarCurso(curso: Curso) {
        const yaEsta = cursosActivos(leer()).some((c) => c.id_unico === curso.id_unico);
        if (yaEsta) analiticas.quitarCurso(curso);
        else analiticas.agregarCurso(curso);
        despachar({ tipo: 'alternarCurso', curso });
      },
      resolverTraslape(curso: Curso, conflictos: Curso[]) {
        analiticas.agregarCurso(curso);
        despachar({ tipo: 'resolverTraslape', curso, conflictos });
      },
      /** Pasa un resultado del modo automático al manual. */
      transferir(indice: number, horario: Curso[]) {
        analiticas.transferir(indice, horario);
        despachar({ tipo: 'transferir', horario });
      },
      limpiarHorario() {
        analiticas.herramienta('clear_all');
        despachar({ tipo: 'limpiarHorario' });
      },
      deshacer() {
        analiticas.herramienta('undo');
        despachar({ tipo: 'deshacer' });
      },
      rehacer() {
        analiticas.herramienta('redo');
        despachar({ tipo: 'rehacer' });
      },

      crearHorario: () => despachar({ tipo: 'crearHorario', id: `sched_${Date.now()}` }),
      activarHorario: (id: string) => despachar({ tipo: 'activarHorario', id }),
      renombrarHorario: (nombre: string) => despachar({ tipo: 'renombrarHorario', nombre }),
      eliminarHorario: () => despachar({ tipo: 'eliminarHorario' }),

      alternarCandidato(curso: Curso) {
        const grupos = leer().bolsa[curso.asignatura] || [];
        if (!grupos.some((c) => c.id_unico === curso.id_unico)) {
          analiticas.agregarCandidato(curso, grupos.length + 1);
        }
        despachar({ tipo: 'alternarCandidato', curso });
      },
      quitarDeBolsa: (asignatura: string) => despachar({ tipo: 'quitarDeBolsa', asignatura }),
      vaciarBolsa: () => despachar({ tipo: 'vaciarBolsa' }),

      /** Lanza un Error con el mensaje para el alumno si la actividad no es válida. */
      agregarActividad(datos: DatosActividad, modo: Modo) {
        const e = leer();
        const actividad = crearActividad(datos, {
          cursos: modo === 'manual' ? cursosActivos(e) : [],
          actividades: e.actividades,
        });
        analiticas.agregarActividad(actividad);
        despachar({ tipo: 'agregarActividad', actividad });
      },
      quitarActividad: (id: Id) => despachar({ tipo: 'quitarActividad', id }),

      confirmarHorario() {
        const e = leer();
        analiticas.guardarHorario({
          cursos: cursosActivos(e),
          actividades: e.actividades,
          semestre: e.semestre,
          modo: 'manual',
          confirmado: true,
        });
      },
      borrarTodo: () => despachar({ tipo: 'borrarTodo' }),
    };
  }, []);

  return { estado, cursos, avisos, guardado, acciones };
}

export type Horarios = ReturnType<typeof useHorarios>;
export type Acciones = Horarios['acciones'];
