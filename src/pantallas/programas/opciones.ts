import { temaDe } from '../../logica/programas/temas.ts';
import { nombreTipo } from '../../logica/programas/textos.ts';
import type { FiltrosProgramas } from '../../tiposProgramas.ts';

export const LUGARES: [FiltrosProgramas['lugar'], string][] = [
  ['', 'Cualquier lugar'],
  ['facultad', 'Facultad de Psicología'],
  ['unam', 'Toda la UNAM'],
  ['fuera', 'Fuera de la UNAM'],
];

export const alternar = (lista: string[], valor: string) =>
  lista.includes(valor) ? lista.filter((x) => x !== valor) : [...lista, valor];

interface FiltroActivo {
  nombre: string;
  /** Lo que hay que cambiar para quitarlo */
  quitar: Partial<FiltrosProgramas>;
}

export function filtrosActivos(f: FiltrosProgramas): FiltroActivo[] {
  const deLista = (grupo: 'modalidad' | 'turno' | 'tema', nombrar = (v: string) => v) =>
    f[grupo].map((v) => ({ nombre: nombrar(v), quitar: { [grupo]: alternar(f[grupo], v) } }));
  const activos: FiltroActivo[] = [];
  if (f.tipo) activos.push({ nombre: nombreTipo(f.tipo), quitar: { tipo: '' } });
  if (f.lugar) activos.push({ nombre: LUGARES.find(([v]) => v === f.lugar)![1], quitar: { lugar: '' } });
  activos.push(...deLista('modalidad'), ...deLista('turno'), ...deLista('tema', (v) => temaDe(v).nombre));
  if (f.finDeSemana) activos.push({ nombre: 'Fines de semana', quitar: { finDeSemana: false } });
  if (f.apoyoEconomico) activos.push({ nombre: 'Con apoyo económico', quitar: { apoyoEconomico: false } });
  return activos;
}
