// Registro de uso para la investigación. Mismos eventos y tablas que sada_analytics.js,
// pero no hace nada hasta llamar a iniciar(), es decir, hasta que el alumno acepta.
import { VERSION_APP } from './config.ts';
import { VERSION_AVISO } from './consentimiento.ts';
import { crearClienteSupabase } from './supabase.ts';
import type { Actividad, Bolsa, Corrida, Curso, Formato, Modo, Sesion } from '../tipos.ts';

type Datos = Record<string, unknown>;

interface Evento {
  session_id: string | null;
  visitor_id: string | null;
  event_type: string;
  event_data: Datos;
  created_at: string;
}

interface Horario {
  cursos: Curso[];
  actividades: Actividad[];
  semestre: string;
  modo: Modo;
  /** false: copia automática */
  confirmado: boolean;
}

const INTERVALO_ENVIO = 10000;
const MAX_COLA = 50;

// --- Identificador del visitante (idéntico al original para que los datos empaten) ---

function generarHuella() {
  const texto = [
    navigator.userAgent, `${screen.width}x${screen.height}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language,
    screen.colorDepth, navigator.hardwareConcurrency || 0,
    navigator.maxTouchPoints || 0, new Date().getTimezoneOffset(),
  ].join('|');
  let hash = 0;
  for (let i = 0; i < texto.length; i++) hash = ((hash << 5) - hash + texto.charCodeAt(i)) | 0;
  return `fp_${Math.abs(hash).toString(36)}`;
}

function huellaAUUID(huella: string) {
  let h1 = 0, h2 = 0, h3 = 0, h4 = 0;
  for (let i = 0; i < huella.length; i++) {
    const c = huella.charCodeAt(i);
    h1 = ((h1 << 5) - h1 + c) | 0;
    h2 = ((h2 << 7) - h2 + c) | 0;
    h3 = ((h3 << 11) - h3 + c) | 0;
    h4 = ((h4 << 13) - h4 + c) | 0;
  }
  const hex = (n: number) => (Math.abs(n) % 0xffff).toString(16).padStart(4, '0');
  return `${hex(h1)}${hex(h2)}-${hex(h3)}-4${hex(h4).slice(1)}-a${hex(h1 ^ h3).slice(1)}-${hex(h2 ^ h4)}${hex(h1 ^ h4)}${hex(h2 ^ h3)}`;
}

function tipoDeDispositivo() {
  const ua = navigator.userAgent;
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android.*mobile|opera m(ob|in)/i.test(ua)) return 'mobile';
  return 'desktop';
}

/** Fecha y hora local con su zona, por ejemplo 2026-12-15T14:45:00-06:00 */
function fechaLocal() {
  const d = new Date();
  const p = (n: number) => String(Math.abs(n)).padStart(2, '0');
  const zona = -d.getTimezoneOffset();
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` +
    `T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` +
    `${zona >= 0 ? '+' : '-'}${p(Math.trunc(zona / 60))}:${p(zona % 60)}`
  );
}

// --- Forma de los datos ---

const resumenCurso = (c: Curso) => ({ materia: c.asignatura, profesor: c.profesor, grupo: c.grupo });
const horas = (sesiones: Sesion[]) => sesiones.map(({ dia, inicio, fin }) => ({ dia, inicio, fin }));
const cursoCompleto = (c: Curso) => ({
  asignatura: c.asignatura, profesor: c.profesor, grupo: c.grupo, clave: c.clave,
  creditos: c.creditos, area: c.area || '', sesiones: horas(c.sesiones),
});
// En el modo automático las actividades extra vienen dentro del horario: no son materias.
const soloMaterias = (cursos: Curso[]) => cursos.filter((c) => !c.esActividad);
// El nombre de una actividad es texto libre y puede ser personal: solo se envían sus horas.
const actividadSinNombre = (a: Actividad) => ({ sesiones: horas(a.sesiones) });

function metricas(cursos: Curso[]) {
  const sesiones = cursos.flatMap((c) => c.sesiones || []);
  const inicios = sesiones.map((s) => s.min_inicio).filter((v) => v > 0);
  const fines = sesiones.map((s) => s.min_fin).filter((v) => v > 0);
  const primera = inicios.length ? Math.min(...inicios) : null;
  const ultima = fines.length ? Math.max(...fines) : null;
  let turno: 'matutino' | 'vespertino' | 'mixto' | null = null;
  if (primera !== null && ultima !== null) {
    if (ultima <= 840) turno = 'matutino'; // termina antes de 14:00
    else if (primera >= 780) turno = 'vespertino'; // empieza desde 13:00
    else turno = 'mixto';
  }
  return {
    dias_asistencia: new Set(sesiones.map((s) => s.dia)).size,
    hora_inicio_min: primera,
    hora_fin_max: ultima,
    turno,
  };
}

export function crearAnaliticas(base = crearClienteSupabase()) {
  let activa = false; // el alumno aceptó
  let lista = false; // la sesión ya existe en la base
  let visitante: string | null = null;
  let sesion: string | null = null;
  let inicioSesion = 0;
  let cola: Evento[] = [];
  let temporizador: ReturnType<typeof setInterval> | undefined;
  let ultimoHorario = '';
  let semestreUsado: string | null = null;
  const modos = new Set<string>();

  const ids = () => ({ session_id: sesion, visitor_id: visitante });

  function evento(tipo: string, datos: Datos = {}) {
    if (!activa) return;
    cola.push({ ...ids(), event_type: tipo, event_data: datos, created_at: fechaLocal() });
    if (cola.length >= MAX_COLA) enviarCola();
  }

  function enviarCola(alSalir = false) {
    if (!lista || !cola.length) return;
    const lote = cola;
    cola = [];
    base.insertar('events', lote, { alSalir });
  }

  function estadisticaProfesor(c: Curso, semestre: string | number, campo: 'selected' | 'final') {
    base.rpc('increment_prof_stat', {
      p_semester: String(semestre || ''), p_materia: c.asignatura, p_profesor: c.profesor,
      p_grupo: c.grupo, p_clave: c.clave || '', p_field: campo,
    });
  }

  const alOcultar = () => document.hidden && enviarCola(true);

  /** Llamar solo con consentimiento. */
  async function iniciar() {
    if (activa) return;
    activa = true;
    const huella = generarHuella();
    visitante = huellaAUUID(huella);
    const estaSesion = crypto.randomUUID();
    sesion = estaSesion;
    inicioSesion = Date.now();
    try {
      localStorage.setItem('sada_visitor_id', visitante);
      localStorage.setItem('sada_fingerprint', huella);
    } catch {
      // no es indispensable: el identificador se recalcula en cada visita
    }
    evento('app_start', { version: VERSION_APP, aviso: VERSION_AVISO });

    await base.insertar('visitors', {
      id: visitante, fingerprint: huella, device_type: tipoDeDispositivo(),
      screen_width: screen.width, screen_height: screen.height,
      user_agent: navigator.userAgent.substring(0, 500),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language, last_seen: fechaLocal(),
    });
    if (sesion !== estaSesion) return; // retiró su consentimiento mientras tanto

    const utm = new URLSearchParams(location.search);
    await base.insertar('sessions', {
      id: sesion, visitor_id: visitante, referrer: document.referrer || null,
      utm_source: utm.get('utm_source'), utm_medium: utm.get('utm_medium'),
      utm_campaign: utm.get('utm_campaign'), landing_page: location.pathname,
      started_at: fechaLocal(),
    });
    if (sesion !== estaSesion) return;

    lista = true;
    if (semestreUsado) base.actualizar(`sessions?id=eq.${sesion}`, { semester_used: semestreUsado });
    temporizador = setInterval(() => enviarCola(), INTERVALO_ENVIO);
    document.addEventListener('visibilitychange', alOcultar);
  }

  /** El alumno retiró su consentimiento: se descarta lo pendiente y no se envía nada más. */
  function detener() {
    activa = false;
    lista = false;
    cola = [];
    sesion = null;
    visitante = null;
    ultimoHorario = '';
    modos.clear();
    clearInterval(temporizador);
    document.removeEventListener('visibilitychange', alOcultar);
  }

  function horarioParaGuardar({ cursos, actividades, semestre, modo, confirmado }: Horario) {
    return {
      ...ids(), mode: modo, semester: semestre || '', confirmed: confirmado,
      cursos: cursos.map(cursoCompleto),
      total_creditos: cursos.reduce((s, c) => s + (c.creditos || 0), 0),
      total_materias: cursos.length,
      actividades: actividades.map(actividadSinNombre),
      created_at: fechaLocal(),
    };
  }

  return {
    iniciar,
    detener,

    entrar(semestre: string) {
      // Se recuerda aunque aún no acepte, para completar su sesión si acepta después.
      semestreUsado = semestre;
      evento('enter_workspace', { semester: semestre });
      if (lista) base.actualizar(`sessions?id=eq.${sesion}`, { semester_used: semestre });
    },
    cambiarSemestre: (semestre: string) => evento('change_semester', { semester: semestre }),
    cambiarModo(modo: Modo | 'resultados') {
      if (activa) modos.add(modo);
      evento('change_mode', { mode: modo });
    },
    herramienta: (nombre: string, datos?: Datos) => evento('use_tool', { tool: nombre, ...datos }),

    agregarCurso(c: Curso) {
      if (!activa) return;
      evento('add_course', {
        materia: c.asignatura, clave: c.clave, grupo: c.grupo, profesor: c.profesor,
        semestre: c.semestre, creditos: c.creditos,
      });
      estadisticaProfesor(c, c.semestre, 'selected');
    },
    quitarCurso: (c: Curso) =>
      evento('remove_course', { materia: c.asignatura, grupo: c.grupo, profesor: c.profesor }),
    agregarCandidato: (c: Curso, total: number) =>
      evento('add_to_bolsa', {
        materia: c.asignatura, grupos_count: total, grupo: c.grupo, profesor: c.profesor,
        clave: c.clave,
      }),
    agregarActividad: (a: Actividad) =>
      evento('add_activity', {
        dias: a.sesiones.map((s) => s.dia), inicio: a.sesiones[0].inicio, fin: a.sesiones[0].fin,
      }),

    generar({ bolsa, semestre, corrida }: { bolsa: Bolsa; semestre: string; corrida: Corrida }) {
      const { resultados, totalPosibilidades, tiempoMs, cancelado } = corrida;
      if (!lista || cancelado || !resultados.length) return;
      const materias = Object.keys(bolsa);
      evento('generate_combinations', {
        materias_count: materias.length, materias, total_posibilidades: totalPosibilidades,
        resultados_validos: resultados.length, tiempo_ms: tiempoMs, cancelado: false,
      });
      base.insertar('generated_schedules', {
        ...ids(), mode: 'auto', semester: semestre, materias,
        total_creditos: resultados[0].creditos, total_materias: materias.length,
        combinations_found: resultados.length,
        combinations_shown: Math.min(resultados.length, 50), generation_time_ms: tiempoMs,
      });
    },
    transferir(indice: number, horario: Curso[]) {
      const cursos = soloMaterias(horario);
      evento('transfer_to_manual', {
        combination_index: indice, materias_count: cursos.length,
        materias: cursos.map((c) => c.asignatura),
      });
    },
    exportar(formato: Formato, { modo = 'manual', cursos: horario }: { modo?: Modo; cursos: Curso[] }) {
      const cursos = soloMaterias(horario);
      evento('export_schedule', {
        format: formato, mode: modo, materias_count: cursos.length,
        creditos_total: cursos.reduce((s, c) => s + (c.creditos || 0), 0),
      });
    },

    /** Horario confirmado por el alumno, o copia automática al llegar a los créditos ideales. */
    guardarHorario({ cursos: horario, actividades, semestre, modo, confirmado }: Horario) {
      const cursos = soloMaterias(horario);
      if (!lista || !cursos.length) return;
      const firma = JSON.stringify(cursos.map((c) => c.id_unico).sort());
      if (firma === ultimoHorario && !confirmado) return;
      ultimoHorario = firma;

      base.insertar('schedule_snapshots', {
        ...horarioParaGuardar({ cursos, actividades, semestre, modo, confirmado }),
        ...metricas(cursos),
      });
      evento(confirmado ? 'confirm_final_schedule' : 'auto_snapshot', {
        mode: modo, semester: semestre, total_materias: cursos.length,
        total_creditos: cursos.reduce((s, c) => s + (c.creditos || 0), 0),
        cursos: cursos.map(resumenCurso),
      });
      if (confirmado) cursos.forEach((c) => estadisticaProfesor(c, semestre, 'final'));
    },

    satisfaccion(calificacion: number) {
      if (!lista) return;
      base.actualizar(
        `schedule_snapshots?session_id=eq.${sesion}&confirmed=eq.true&satisfaction=is.null`,
        { satisfaction: calificacion },
      );
      evento('satisfaction_rating', { rating: calificacion });
    },

    /** Al cerrar la página. `cursos` va vacío si el alumno no movió nada en esta visita. */
    salir({ cursos: horario, actividades, semestre }: Pick<Horario, 'cursos' | 'actividades' | 'semestre'>) {
      const cursos = soloMaterias(horario);
      if (!lista) return;
      if (cursos.length) {
        base.insertar(
          'schedule_snapshots',
          horarioParaGuardar({ cursos, actividades, semestre, modo: 'manual', confirmado: false }),
          { alSalir: true },
        );
      }
      enviarCola(true);
      base.actualizar(
        `sessions?id=eq.${sesion}`,
        {
          ended_at: fechaLocal(),
          duration_sec: Math.round((Date.now() - inicioSesion) / 1000),
          mode_used: modos.size ? [...modos] : null,
        },
        { alSalir: true },
      );
    },
  };
}

export const analiticas = crearAnaliticas();
