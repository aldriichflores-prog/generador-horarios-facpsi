// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { agruparOferta } from '../src/logica/oferta.ts';
import { cursosActivos, estadoInicial, reductor } from '../src/logica/estado.ts';
import { cargarEstado, guardarEstado } from '../src/datos/almacen.ts';
import { crearActividad } from '../src/logica/actividades.ts';

const oferta = agruparOferta(
  JSON.parse(readFileSync('public/Horarios_Todos_UNAM.json', 'utf8')),
);
const aplicar = (estado, ...acciones) => acciones.reduce(reductor, estado);
const [a, b] = oferta;
const otra = oferta.find((c) => c.asignatura !== a.asignatura);
const copia = (x) => JSON.parse(JSON.stringify(x));

beforeEach(() => localStorage.clear());

describe('estado', () => {
  it('cambia de grupo, deshace y rehace', () => {
    expect(a.asignatura).toBe(b.asignatura);
    let e = aplicar(estadoInicial(), { tipo: 'alternarCurso', curso: a }, { tipo: 'alternarCurso', curso: b });
    expect(cursosActivos(e)).toEqual([b]);
    e = reductor(e, { tipo: 'deshacer' });
    expect(cursosActivos(e)).toEqual([a]);
    e = reductor(e, { tipo: 'rehacer' });
    expect(cursosActivos(e)).toEqual([b]);
    e = reductor(e, { tipo: 'alternarCurso', curso: b });
    expect(cursosActivos(e)).toEqual([]);
  });

  it('cada horario guarda sus propios cursos', () => {
    let e = aplicar(
      estadoInicial(),
      { tipo: 'alternarCurso', curso: a },
      { tipo: 'crearHorario', id: 'x' },
      { tipo: 'alternarCurso', curso: otra },
    );
    expect(cursosActivos(e)).toEqual([otra]);
    e = reductor(e, { tipo: 'eliminarHorario' });
    expect(cursosActivos(e)).toEqual([a]);
    expect(reductor(e, { tipo: 'eliminarHorario' })).toBe(e); // siempre queda uno
  });
});

describe('guardado', () => {
  const lleno = () =>
    aplicar(
      estadoInicial(),
      { tipo: 'semestre', semestre: '1' },
      { tipo: 'alternarCurso', curso: a },
      { tipo: 'alternarCandidato', curso: otra },
    );

  it('recupera todo al volver a entrar', () => {
    guardarEstado(lleno());
    const { estado, avisos } = cargarEstado(oferta);
    expect(estado).toEqual({ ...lleno(), historial: [], modificado: false });
    expect(avisos).toEqual({ otroPeriodo: false, quitadas: [], actualizadas: [] });
  });

  it('lee lo que guardó la versión anterior', () => {
    localStorage.setItem('unam_schedules_v3', JSON.stringify({ default: { nombre: 'Viejo', cursos: [a] } }));
    localStorage.setItem('unam_active_id_v3', 'default');
    localStorage.setItem('unam_b_v3', JSON.stringify({ [a.asignatura]: [a, b] }));
    const { estado } = cargarEstado(oferta, '2026-2');
    expect(cursosActivos(estado)).toEqual([a]);
    expect(estado.bolsa[a.asignatura]).toEqual([a, b]);
  });

  it('avisa si un grupo cambió o desapareció de la oferta', () => {
    guardarEstado(reductor(lleno(), { tipo: 'alternarCurso', curso: otra }));
    const nueva = copia(oferta).filter((c) => c.id_unico !== otra.id_unico);
    nueva[0].profesor = 'NUEVO PROFESOR';
    const { estado, avisos } = cargarEstado(nueva);
    expect(cursosActivos(estado).map((c) => c.profesor)).toEqual(['NUEVO PROFESOR']);
    expect(avisos.actualizadas).toEqual([`${a.asignatura} (${a.grupo})`]);
    expect(avisos.quitadas).toEqual([`${otra.asignatura} (${otra.grupo})`]);
  });

  it('empieza limpio con la oferta de otro semestre', () => {
    guardarEstado(lleno());
    const { estado, avisos } = cargarEstado(oferta, '2027-1');
    expect(cursosActivos(estado)).toEqual([]);
    expect(avisos.otroPeriodo).toBe(true);
  });

  it.each(['{mal', 'null', '[]', '{}', '{"default":{}}'])('no falla con datos dañados: %s', (texto) => {
    localStorage.setItem('unam_schedules_v3', texto);
    localStorage.setItem('unam_b_v3', texto);
    expect(cargarEstado(oferta).estado).toEqual(estadoInicial());
  });
});

it('rechaza actividades que chocan con el horario', () => {
  const { dia, inicio, fin } = a.sesiones[0];
  const datos = { nombre: 'Trabajo', dias: [dia], inicio, fin, modo: 'manual' };
  expect(() => crearActividad(datos, { cursos: [a], actividades: [] })).toThrow('se traslapa');
  expect(crearActividad(datos, { cursos: [], actividades: [] }).asignatura).toBe('Trabajo');
});

it('junta las actividades que la versión anterior guardaba por separado en cada modo', () => {
  const sesiones = [{ dia: 'LUNES', inicio: '10:00', fin: '11:00', min_inicio: 600, min_fin: 660 }];
  const actividad = { id_unico: 'a', asignatura: 'Inglés', sesiones, esActividad: true };
  guardarEstado({ ...estadoInicial(), actividades: [{ ...actividad, modo: 'auto' }, { ...actividad, id_unico: 'a_m', modo: 'manual' }] });
  expect(cargarEstado(oferta).estado.actividades).toHaveLength(1);
});
