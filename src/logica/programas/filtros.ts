import type { FiltrosProgramas, Programa } from '../../tiposProgramas.ts';

export const SIN_FILTROS: FiltrosProgramas = {
  tipo: '',
  lugar: '',
  modalidad: [],
  turno: [],
  tema: [],
  finDeSemana: false,
  apoyoEconomico: false,
};

const esFacultad = (p: Programa) => /^Facultad de Psicolog[ií]a$/.test(p.dependencia);
// No se usa lugar.enUNAM: dice dónde está el sitio, no de quién es el programa.
const esUNAM = (p: Programa) => p.institucion.startsWith('Universidad Nacional Autónoma de México');

// SIASSyPP lo registra así, con su monto. No cuentan las menciones en "Otro", como "posibilidad de beca".
const daApoyoEconomico = (p: Programa) => /(^|;)\s*Económico:/.test(p.apoyos);

const alguno = (elegidos: string[], valores: string[]) =>
  !elegidos.length || valores.some((v) => elegidos.includes(v));

/** Una regla por grupo. Dentro de un grupo las opciones suman; entre grupos se combinan. */
const REGLAS: Record<keyof FiltrosProgramas, (p: Programa, f: FiltrosProgramas) => boolean> = {
  tipo: (p, f) => !f.tipo || p.tipo === f.tipo,
  lugar: (p, f) =>
    !f.lugar || (f.lugar === 'facultad' ? esFacultad(p) : f.lugar === 'unam' ? esUNAM(p) : !esUNAM(p)),
  modalidad: (p, f) => alguno(f.modalidad, p.modalidad),
  turno: (p, f) => alguno(f.turno, p.turno),
  tema: (p, f) => alguno(f.tema, [p.eje]),
  finDeSemana: (p, f) => !f.finDeSemana || p.dias.includes('Fines de semana'),
  apoyoEconomico: (p, f) => !f.apoyoEconomico || daApoyoEconomico(p),
};
const GRUPOS = Object.keys(REGLAS) as (keyof FiltrosProgramas)[];

export const pasaFiltros = (p: Programa, filtros: FiltrosProgramas) =>
  GRUPOS.every((grupo) => REGLAS[grupo](p, filtros));

/** Cuántos habría con esa opción, respetando los filtros de los demás grupos. */
export const contarOpcion = <G extends keyof FiltrosProgramas>(
  programas: Programa[],
  filtros: FiltrosProgramas,
  grupo: G,
  opcion: FiltrosProgramas[G],
) => {
  const supuesto = { ...filtros, [grupo]: opcion };
  return programas.filter((p) => pasaFiltros(p, supuesto)).length;
};
