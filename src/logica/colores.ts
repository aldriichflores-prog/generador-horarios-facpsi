import type { Colores, Curso } from '../tipos.ts';

// Sin rojo: ese color solo significa traslape.
export const PALETA = ['#6FB1FF', '#F2BE3A', '#3FCFA0', '#FF8A6B', '#B98CFF', '#C9D4F7', '#FF9CCB'];
const BORDES = ['#3F86DB', '#C08F10', '#1F9E76', '#D65F40', '#8A55DB', '#8FA2DB', '#DB6A9F'];

export const bordeDe = (color: string) => BORDES[PALETA.indexOf(color)] ?? '#A9B0BE';

/** Da a cada curso nuevo un color que no esté en uso. También cambia los de la paleta anterior. */
export function completarColores(colores: Colores, cursos: Curso[]): Colores {
  const faltan = cursos.filter((c) => !PALETA.includes(colores[c.id_unico]));
  if (!faltan.length) return colores;
  const nuevos = { ...colores };
  const enUso = cursos.map((c) => nuevos[c.id_unico]).filter((c) => PALETA.includes(c));
  faltan.forEach((c) => {
    const veces = PALETA.map((color) => enUso.filter((u) => u === color).length);
    const color = PALETA[veces.indexOf(Math.min(...veces))];
    nuevos[c.id_unico] = color;
    enUso.push(color);
  });
  return nuevos;
}

/** Colores de un resultado del modo automático, en orden alfabético de materia. */
export function coloresDeOpcion(cursos: Curso[]): Colores {
  const orden = cursos
    .filter((c) => !c.esActividad)
    .sort((a, b) => a.asignatura.localeCompare(b.asignatura));
  return Object.fromEntries(orden.map((c, i) => [c.id_unico, PALETA[i % PALETA.length]]));
}
