// @vitest-environment jsdom
// Modo automático: transferir al manual y datos que se registran.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { crearAnaliticas } from '../src/datos/analiticas.ts';
import { crearClienteSupabase } from '../src/datos/supabase.ts';
import { cursosActivos, estadoInicial, reductor } from '../src/logica/estado.ts';
import { agruparOferta } from '../src/logica/oferta.ts';
import { profesoresEnResultados } from '../src/logica/resultados.ts';

const oferta = agruparOferta(JSON.parse(readFileSync('public/Horarios_Todos_UNAM.json', 'utf8')));
const [curso] = oferta;
const sesiones = [{ dia: 'SABADO', inicio: '09:00', fin: '10:00', min_inicio: 540, min_fin: 600 }];
const actividad = {
  id_unico: 'act_1', asignatura: 'TERAPIA', profesor: 'Actividad Extra', grupo: '-', clave: '-', creditos: 0,
  observaciones: '', sesiones, esActividad: true,
};
const horario = [curso, actividad];

it('transferir separa materias y actividades, y se puede deshacer', () => {
  const antes = [
    { tipo: 'agregarActividad', actividad },
    { tipo: 'agregarActividad', actividad: { ...actividad, id_unico: 'act_2' } },
    { tipo: 'alternarCurso', curso: oferta[5] },
  ].reduce(reductor, estadoInicial());
  const despues = reductor(antes, { tipo: 'transferir', horario });
  expect(cursosActivos(despues)).toEqual([curso]);
  expect(despues.actividades).toEqual([actividad]);

  const deshecho = reductor(despues, { tipo: 'deshacer' });
  expect(cursosActivos(deshecho)).toEqual([oferta[5]]);
  expect(deshecho.actividades.map((a) => a.id_unico)).toEqual(['act_1', 'act_2']);
});

it('las actividades extra nunca se registran como materias', async () => {
  const envios = [];
  const A = crearAnaliticas(
    crearClienteSupabase((url, o) => {
      envios.push({ url, datos: JSON.parse(o.body) });
      return Promise.resolve({ ok: true, status: 201, text: async () => '' });
    }),
  );
  await A.iniciar();
  const datos = { cursos: horario, actividades: [actividad], semestre: '1' };
  A.transferir(0, horario);
  A.exportar('pdf', { modo: 'auto', cursos: horario });
  A.guardarHorario({ ...datos, modo: 'auto', confirmado: true });
  A.salir(datos);
  A.detener();

  const texto = JSON.stringify(envios);
  expect(texto).not.toContain('TERAPIA');
  expect(texto).not.toContain('Actividad Extra');
  const copia = envios.find((e) => e.url.endsWith('schedule_snapshots')).datos;
  expect(copia.total_materias).toBe(1);
  expect(copia.actividades).toEqual([{ sesiones: [{ dia: 'SABADO', inicio: '09:00', fin: '10:00' }] }]);
  expect(envios.filter((e) => e.url.includes('rpc/'))).toHaveLength(1);
});

it('"Actividad Extra" no aparece en el filtro de profesores', () => {
  expect(profesoresEnResultados([{ cursos: horario }])).toEqual([curso.profesor]);
});
