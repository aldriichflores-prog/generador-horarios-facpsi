// Nombres que se leen en pantalla.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { apellido, nombreCorto, nombreMateria, textoHorario, visibleDe } from '../src/logica/nombres.ts';
import { agruparOferta } from '../src/logica/oferta.ts';

const oferta = agruparOferta(JSON.parse(readFileSync('public/Horarios_Todos_UNAM.json', 'utf8')));
const grupo = (numero, materia) => oferta.find((c) => c.grupo === numero && c.asignatura.startsWith(materia));

it('escribe las materias con acentos y sin mayúsculas', () => {
  expect(nombreMateria('HISTORIA DE LA PSICOLOGIA')).toBe('Historia de la psicología');
  expect(nombreMateria('TALLER DE INVESTIGACION II')).toBe('Taller de investigación II');
  expect(nombreCorto('PSICOFISIOLOGIA CLINICA')).toBe('Psicofis.');
  oferta.forEach((c) => {
    expect(nombreMateria(c.asignatura)).not.toMatch(/[A-ZÁÉÍÓÚÑ]{4,}/);
    expect(nombreCorto(c.asignatura).length).toBeLessThanOrEqual(10);
  });
});

it('usa el nombre de las observaciones cuando el profesor está pendiente', () => {
  const pendiente = grupo('1002', 'MODELOS');
  expect(visibleDe(pendiente)).toEqual({
    profesor: 'Dr. Martin Manzanares Ruiz',
    nota: 'Invitado del Instituto de Investigaciones Sociales, UNAM',
  });
  expect(apellido(grupo('1001', 'BASES'))).toBe('Sanchez');
});

it('junta los días con la misma hora', () => {
  expect(textoHorario(grupo('1001', 'BASES'))).toBe('Mar y Jue, 07:00 a 08:30');
});
