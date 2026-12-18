// @vitest-environment jsdom
// Compara las peticiones a Supabase con las de sada_analytics.js. Ninguna sale a internet.
import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { crearAnaliticas } from '../src/datos/analiticas.ts';
import { crearClienteSupabase } from '../src/datos/supabase.ts';
import { agruparOferta } from '../src/logica/oferta.ts';

const oferta = agruparOferta(
  JSON.parse(readFileSync('public/Horarios_Todos_UNAM.json', 'utf8')),
);
const cursos = [oferta[0], oferta.find((c) => c.asignatura !== oferta[0].asignatura)];
const actividades = [
  { asignatura: 'TERAPIA', sesiones: [{ dia: 'LUNES', inicio: '16:00', fin: '17:00', min_inicio: 960, min_fin: 1020 }] },
];
const bolsa = { [cursos[0].asignatura]: [cursos[0]], [cursos[1].asignatura]: [cursos[1]] };
const corrida = { resultados: [{ creditos: 12 }], totalPosibilidades: 1, tiempoMs: 7, cancelado: false };

function grabadora() {
  const peticiones = [];
  return {
    peticiones,
    enviar(url, o) {
      peticiones.push({
        url, metodo: o.method, headers: o.headers, keepalive: !!o.keepalive, datos: JSON.parse(o.body),
      });
      return Promise.resolve({ ok: true, status: 201, text: async () => '' });
    },
  };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date('2026-12-15T14:45:00'), toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000000');
});

it('envía lo mismo que la versión anterior, salvo los cambios acordados', async () => {
  const viejo = grabadora();
  vi.stubGlobal('fetch', viejo.enviar);
  (0, eval)(readFileSync('pruebas/original/sada_analytics.js', 'utf8'));
  const V = window.SadaAnalytics;
  await vi.waitFor(() => expect(V.isReady()).toBe(true));
  V.trackEntrarWorkspace('1');
  V.trackCambiarSemestre('2');
  V.trackCambiarModo('manual');
  V.trackHerramienta('undo');
  V.trackAgregarCurso(cursos[0]);
  V.trackEliminarCurso(cursos[0]);
  V.trackAgregarBolsa(cursos[0].asignatura, 1, cursos[0]);
  V.trackCustom('add_activity', { name: 'TERAPIA', dias: ['LUNES'], inicio: '16:00', fin: '17:00' });
  V.trackGenerarCombinaciones({
    materiasCount: 2, materias: Object.keys(bolsa), totalPosibilidades: 1, resultadosValidos: 1,
    tiempoMs: 7, semestre: '1', totalCreditos: 12, cancelado: false,
  });
  V.trackTransferir(3, cursos);
  V.trackExportar('pdf', { modo: 'manual', materiasCount: 2, creditosTotal: cursos[0].creditos + cursos[1].creditos });
  V.saveSnapshot(cursos, actividades, '1', 'manual', false);
  V.saveSnapshot(cursos, actividades, '1', 'manual', false); // repetido: no se envía
  V.saveSnapshot(cursos, actividades, '1', 'manual', true);
  V.updateSatisfaction(5);
  V.saveExitSnapshot(cursos, actividades, '1', 'manual');
  window.dispatchEvent(new Event('beforeunload'));
  vi.unstubAllGlobals();

  const nuevo = grabadora();
  const N = crearAnaliticas(crearClienteSupabase(nuevo.enviar));
  await N.iniciar();
  N.entrar('1');
  N.cambiarSemestre('2');
  N.cambiarModo('manual');
  N.herramienta('undo');
  N.agregarCurso(cursos[0]);
  N.quitarCurso(cursos[0]);
  N.agregarCandidato(cursos[0], 1);
  N.agregarActividad(actividades[0]);
  N.generar({ bolsa, semestre: '1', corrida });
  N.transferir(3, cursos);
  N.exportar('pdf', { cursos });
  const horario = { cursos, actividades, semestre: '1', modo: 'manual' };
  N.guardarHorario({ ...horario, confirmado: false });
  N.guardarHorario({ ...horario, confirmado: false });
  N.guardarHorario({ ...horario, confirmado: true });
  N.satisfaccion(5);
  N.salir({ cursos, actividades, semestre: '1' });

  // Cambios acordados: sin nombre de actividad y con un evento que marca la versión.
  const esperado = JSON.parse(
    JSON.stringify(viejo.peticiones, (clave, v) => (v === 'TERAPIA' ? undefined : v)),
  );
  const obtenido = JSON.parse(JSON.stringify(nuevo.peticiones));
  const lote = obtenido.find((p) => p.url.endsWith('/events'));
  expect(lote.datos.shift().event_type).toBe('app_start');

  expect(obtenido).toEqual(esperado);
  expect(obtenido.length).toBeGreaterThan(10);
  expect(JSON.stringify(nuevo.peticiones)).not.toContain('TERAPIA');
});

it('no envía nada sin consentimiento ni después de retirarlo', async () => {
  const { peticiones, enviar } = grabadora();
  const A = crearAnaliticas(crearClienteSupabase(enviar));
  const usar = () => {
    A.entrar('1');
    A.agregarCurso(cursos[0]);
    A.generar({ bolsa, semestre: '1', corrida });
    A.guardarHorario({ cursos, actividades, semestre: '1', modo: 'manual', confirmado: true });
    A.satisfaccion(5);
    vi.advanceTimersByTime(30000);
    A.salir({ cursos, actividades, semestre: '1' });
  };
  usar();
  expect(peticiones).toEqual([]);
  expect(localStorage.getItem('sada_visitor_id')).toBeNull();

  // Si acepta después de entrar, la sesión queda con su semestre.
  await A.iniciar();
  expect(peticiones.map((p) => p.url.split('/v1/')[1].split('?')[0])).toEqual(['visitors', 'sessions', 'sessions']);
  expect(peticiones[2].datos).toEqual({ semester_used: '1' });

  const antes = peticiones.length;
  A.detener();
  usar();
  expect(peticiones.length).toBe(antes);
});

it('si retira el consentimiento mientras se abre la sesión, no la abre', async () => {
  const { peticiones, enviar } = grabadora();
  const A = crearAnaliticas(crearClienteSupabase(enviar));
  const apertura = A.iniciar();
  A.detener();
  await apertura;
  expect(peticiones.filter((p) => p.url.includes('sessions'))).toEqual([]);
});
