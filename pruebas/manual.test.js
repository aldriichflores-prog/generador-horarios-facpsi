// Modo manual: compara con app.js donde hay equivalente y cubre lo corregido.
import { describe, expect, it } from 'vitest';
import { abrirOriginal, filas } from './original.js';
import { agruparOferta, filtrarPorSemestre } from '../src/logica/oferta.ts';
import { PALETA, completarColores } from '../src/logica/colores.ts';
import { cursosActivos, estadoInicial, reductor } from '../src/logica/estado.ts';
import { horarioACSV, horarioACuadricula, rangoDeHoras } from '../src/logica/exportar.ts';
import { gruposDe, situacionDeGrupo } from '../src/logica/grupos.ts';

const original = abrirOriginal();
const oferta = agruparOferta(filas);
const ACA = 'APRENDIZAJE Y CONDUCTA ADAPTAT. III';

const sesion = (dia, inicio, fin) => {
  const min = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  return { dia, inicio, fin, min_inicio: min(inicio), min_fin: min(fin) };
};
const actividad = (id, modo, ...sesiones) => ({
  id_unico: id, asignatura: id, profesor: 'Actividad Extra', grupo: '-', creditos: 0, clave: '-',
  observaciones: '', semestre: 0, area: 'EXTRA', esActividad: true, modo, sesiones,
});

/** Un grupo por materia del semestre, sin importar traslapes. */
const unoPorMateria = (semestre, i = 0) => {
  const cursos = filtrarPorSemestre(oferta, semestre);
  return [...new Set(cursos.map((c) => c.asignatura))].map((m) => {
    const grupos = gruposDe(cursos, m);
    return grupos[i % grupos.length];
  });
};

describe('tarjetas de grupo', () => {
  it.each(['1', '3', '4', '6', '8'])('muestra los mismos estados en semestre %s', (semestre) => {
    original.window.document.getElementById('semestre-selector').value = semestre;
    const cursos = filtrarPorSemestre(oferta, semestre);
    for (const i of [0, 3]) {
      const horario = unoPorMateria(semestre, i).slice(0, 5);
      const actividades = [actividad('TRABAJO', 'manual', sesion('LUNES', '09:00', '12:00'))];
      original.poner('miHorario', horario);
      original.poner('actividadesExtra', actividades);
      for (const materia of new Set(cursos.map((c) => c.asignatura))) {
        const grupos = gruposDe(cursos, materia);
        if (grupos.length < 2) continue; // aquí la versión anterior fallaba
        original.window.__m = materia;
        original.ejecutar('cargarPanelGrupos(__m)');
        const tarjetas = [...original.window.document.querySelectorAll('#contenedor-grupos .grupo-card')];
        const esperado = tarjetas.map((t) => [
          parseInt(t.querySelector('.grupo-card-v2__group').textContent.replace('Grupo', '')),
          t.className.match(/v2--(\w+)/)[1],
          t.hasAttribute('role'),
        ]);
        const obtenido = grupos.map((g) => {
          const { estado } = situacionDeGrupo(g, horario, actividades);
          return [parseInt(g.grupo), estado === 'bloqueada' ? 'traslape' : estado, estado !== 'bloqueada'];
        });
        expect(obtenido).toEqual(esperado);
      }
    }
  });

  it('incluye las materias que solo tienen un grupo', () => {
    const cursos = filtrarPorSemestre(oferta, '8');
    expect(gruposDe(cursos, 'ENSEANZA DE LA PSICOLOGIA')).toHaveLength(1);
  });
});

describe('colores', () => {
  it('da un color libre a los cursos nuevos y cambia los de la paleta anterior', () => {
    const [a, b, c] = oferta;
    const colores = completarColores({ [a.id_unico]: PALETA[1], [b.id_unico]: '#FFD8D6' }, [a, b, c]);
    expect(colores).toEqual({ [a.id_unico]: PALETA[1], [b.id_unico]: PALETA[0], [c.id_unico]: PALETA[2] });
  });
});

describe('exportar', () => {
  it('genera el mismo CSV', () => {
    const cursos = unoPorMateria('4');
    original.poner('miHorario', cursos);
    let enlace;
    original.window.HTMLAnchorElement.prototype.click = function click() {
      enlace = this.href;
    };
    original.ejecutar('descargarCSV()');
    const esperado = decodeURI(enlace).replace('data:text/csv;charset=utf-8,', '');
    // Los saltos de línea dentro de un enlace se pierden; se comparan sin ellos.
    expect(horarioACSV(cursos).replace(/\n/g, '')).toBe(esperado.replace(/\n/g, ''));
  });

  it('la cuadrícula crece si algo empieza antes de las 7 o termina después de las 21', () => {
    expect(rangoDeHoras([])).toEqual({ desde: 420, hasta: 1260 });
    const cursos = [actividad('A', 'manual', sesion('LUNES', '06:15', '07:00'), sesion('SABADO', '20:30', '22:15'))];
    expect(rangoDeHoras(cursos)).toEqual({ desde: 360, hasta: 1350 });
    const { filas: renglones, bloques } = horarioACuadricula(cursos);
    expect(renglones[0]).toBe('06:00 - 06:30');
    expect(bloques.map(({ fila, columna, alto }) => [fila, columna, alto])).toEqual([[0, 0, 2], [29, 5, 4]]);
  });
});

describe('estado del modo manual', () => {
  const aplicar = (...acciones) => acciones.reduce(reductor, estadoInicial());

  it('al resolver un traslape quita todo lo que choca, también actividades, y se puede deshacer', () => {
    const curso = oferta[0];
    const { dia, inicio, fin } = curso.sesiones[0];
    const choca = actividad('CHOCA', 'manual', sesion(dia, inicio, fin));
    const otra = actividad('OTRA', 'manual', sesion('SABADO', '10:00', '11:00'));
    const auto = actividad('AUTO', 'auto', sesion(dia, inicio, fin));
    const antes = aplicar(
      { tipo: 'agregarActividad', actividad: auto },
      { tipo: 'agregarActividad', actividad: choca },
      { tipo: 'agregarActividad', actividad: otra },
    );
    const { conflictos } = situacionDeGrupo(curso, [], [choca, otra]);
    const despues = reductor(antes, { tipo: 'resolverTraslape', curso, conflictos });
    expect(cursosActivos(despues)).toEqual([curso]);
    expect(despues.actividades).toEqual([auto, otra]);

    const deshecho = reductor(despues, { tipo: 'deshacer' });
    expect(cursosActivos(deshecho)).toEqual([]);
    expect(deshecho.actividades).toEqual([auto, choca, otra]);
  });
});

it('ACA III bloquea la práctica que no corresponde', () => {
  const cuarto = filtrarPorSemestre(oferta, '4');
  const teoria = gruposDe(cuarto, ACA)[0];
  const estados = gruposDe(cuarto, `${ACA} (PRACTICA)`).map((p) => [
    teoria.observaciones.includes(p.grupo),
    situacionDeGrupo(p, [teoria], []).estado !== 'bloqueada',
  ]);
  expect(estados.some(([corresponde]) => corresponde)).toBe(true);
  estados.forEach(([corresponde, permitida]) => expect(permitida).toBe(corresponde));
});
