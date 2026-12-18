// Compara los módulos nuevos con el app.js original usando la oferta real.
import { describe, expect, it } from 'vitest';
import { abrirOriginal, filas } from './original.js';
import { agruparOferta, filtrarPorSemestre, materiasPorArea } from '../src/logica/oferta.ts';
import { obtenerChoques } from '../src/logica/choques.ts';
import { analizarConflictos, contarPosibilidades, generarCombinaciones } from '../src/logica/generador.ts';
import { filtrarYOrdenar, profesoresEnResultados } from '../src/logica/resultados.ts';
import { ordenarCursos } from '../src/logica/orden.ts';

const original = abrirOriginal();
const oferta = agruparOferta(filas);
const SEMESTRES = ['1', '2', '3', '4', '5', '6', '7', '8', 'adicional'];
const ACA = 'APRENDIZAJE Y CONDUCTA ADAPTAT. III';

// Azar con semilla: cada corrida prueba los mismos casos.
let semilla = 20261215;
function azar(n) {
  semilla = (semilla * 1103515245 + 12345) % 2147483648;
  return Math.floor((semilla / 2147483648) * n);
}
function muestra(lista, n) {
  const copia = [...lista];
  return Array.from({ length: Math.min(n, copia.length) }, () => copia.splice(azar(copia.length), 1)[0]);
}

const actividad = {
  id_unico: 'act_1', asignatura: 'TRABAJO', profesor: 'Actividad Extra', grupo: '-', creditos: 0,
  clave: '-', observaciones: '', semestre: 0, area: 'EXTRA', esActividad: true, modo: 'auto',
  sesiones: ['LUNES', 'MIERCOLES'].map((dia) => ({
    dia, inicio: '16:00', fin: '18:00', min_inicio: 960, min_fin: 1080,
  })),
};

function casos() {
  const lista = [];
  SEMESTRES.forEach((semestre) => {
    const cursos = filtrarPorSemestre(oferta, semestre);
    const materias = [...new Set(cursos.map((c) => c.asignatura))];
    for (let i = 0; i < 10; i++) {
      const bolsa = {};
      muestra(materias, 2 + azar(5)).forEach((m) => {
        bolsa[m] = muestra(cursos.filter((c) => c.asignatura === m), 1 + azar(5));
      });
      lista.push({ nombre: `semestre ${semestre}, caso ${i + 1}`, bolsa, actividades: i % 3 ? [] : [actividad] });
    }
  });
  const cuarto = filtrarPorSemestre(oferta, '4');
  const bolsaACA = {};
  [ACA, `${ACA} (PRACTICA)`].forEach((m) => (bolsaACA[m] = cuarto.filter((c) => c.asignatura === m)));
  lista.push({ nombre: 'ACA III con su práctica', bolsa: bolsaACA, actividades: [] });

  // Un semestre completo con todos sus grupos: llega al tope de 5000.
  const primero = filtrarPorSemestre(oferta, '1');
  const completa = {};
  [...new Set(primero.map((c) => c.asignatura))].slice(0, 5).forEach((m) => {
    completa[m] = primero.filter((c) => c.asignatura === m);
  });
  lista.push({ nombre: 'primer semestre, todos los grupos', bolsa: completa, actividades: [] });
  return lista;
}

async function generarEnOriginal({ bolsa, actividades }) {
  original.poner('bolsa', bolsa);
  original.poner('actividadesExtra', actividades);
  await original.ejecutar('generarCombinaciones()');
  return original.valor('RESULTADOS_GLOBALES');
}

describe('paridad con el generador original', () => {
  it('agrupa igual la oferta', () => {
    expect(oferta).toEqual(original.valor('BD_AGRUPADA'));
  });

  it.each(SEMESTRES)('muestra las mismas materias en semestre %s', (semestre) => {
    original.window.document.getElementById('semestre-selector').value = semestre;
    for (const sistema of semestre === 'adicional' ? ['escolarizado', 'sua'] : ['escolarizado']) {
      if (semestre === 'adicional') {
        original.window.document.getElementById('alerta-semestre').innerHTML =
          `<select id="filtro-sistema"><option value="${sistema}"></option></select>`;
      }
      const cursos = filtrarPorSemestre(oferta, semestre, sistema);
      expect(cursos).toEqual(original.valor('obtenerMateriasActivas()'));
      for (const texto of ['', 'psico']) {
        original.window.document.getElementById('buscador').value = texto;
        original.ejecutar('filtrarMaterias()');
        const enPantalla = [...original.window.document.querySelectorAll('#lista-materias .ml-item-name')];
        expect(materiasPorArea(cursos, texto).flatMap((a) => a.materias)).toEqual(
          enPantalla.map((e) => e.textContent),
        );
      }
    }
  });

  it('detecta los mismos traslapes', () => {
    for (let i = 0; i < 150; i++) {
      const curso = oferta[azar(oferta.length)];
      const otros = muestra(oferta, 25);
      original.poner('window.__c', curso);
      original.poner('window.__l', otros);
      expect(obtenerChoques(curso, otros)).toEqual(original.valor('obtenerChoques(__c, __l)'));
    }
  });

  it('ordena igual', () => {
    const cursos = muestra(oferta, 40);
    for (const criterio of ['materia', 'profesor', 'grupo', 'horas', 'cronologico']) {
      original.poner('miHorario', cursos);
      original.ejecutar(`ordenarMiHorario('${criterio}')`);
      expect(ordenarCursos(cursos, criterio)).toEqual(original.valor('miHorario'));
    }
  });

  it.each(casos())('genera lo mismo: $nombre', async (caso) => {
    const esperado = await generarEnOriginal(caso);
    const { resultados } = await generarCombinaciones(caso.bolsa, { actividades: caso.actividades });
    expect(resultados).toEqual(esperado);

    // Mismo reporte de conflictos (nombre y número de combinaciones desbloqueadas).
    if (!esperado.length) {
      await original.ejecutar('iniciarAnalisisProfundo()');
      const tarjetas = [...original.window.document.querySelectorAll('#resultados-auto .card')];
      expect(analizarConflictos(caso.bolsa, caso.actividades).map((r) => [r.ignorada, r.validas])).toEqual(
        tarjetas.map((t) => [
          t.querySelector('h5 span').textContent,
          parseInt(t.querySelector('p strong').textContent),
        ]),
      );
    }
  });

  it('filtra y ordena igual los resultados', async () => {
    const caso = casos().at(-1);
    const todos = await generarEnOriginal(caso);
    const profesor = profesoresEnResultados(todos)[0];
    const doc = original.window.document;
    for (const orden of ['dias', 'creditos', 'huecos']) {
      for (const turno of ['', 'matutino', 'vespertino']) {
        for (const diasLibres of [[], ['VIERNES']]) {
          for (const profesores of [[], [profesor]]) {
            doc.getElementById('sort-resultados').value = orden;
            doc.getElementById('filtro-turno').value = turno;
            doc.querySelectorAll('.chk-filtro-dia').forEach((c) => (c.checked = diasLibres.includes(c.value)));
            doc.querySelectorAll('.chk-filtro-profe').forEach((c) => (c.checked = profesores.includes(c.value)));
            original.ejecutar('aplicarOrdenYFiltro()');
            expect(filtrarYOrdenar(todos, { orden, turno, diasLibres, profesores })).toEqual(
              original.valor('RESULTADOS_MOSTRADOS'),
            );
          }
        }
      }
    }
  });
});

describe('correcciones respecto al original', () => {
  it('mide el tiempo completo de la generación', async () => {
    const primero = filtrarPorSemestre(oferta, '1');
    const bolsa = Object.fromEntries(
      [...new Set(primero.map((c) => c.asignatura))].map((m) => [m, primero.filter((c) => c.asignatura === m)]),
    );
    expect(contarPosibilidades(bolsa)).toBeGreaterThan(1);
    const inicio = performance.now();
    const { tiempoMs } = await generarCombinaciones(bolsa);
    expect(Math.abs(performance.now() - inicio - tiempoMs)).toBeLessThan(50);
  });

  it('permite cancelar', async () => {
    const { cancelado, resultados } = await generarCombinaciones(
      { A: [oferta[0]] },
      { senal: AbortSignal.abort() },
    );
    expect(cancelado).toBe(true);
    expect(resultados).toEqual([]);
  });
});
