// Forma de public/programas/programas.json y meta.json.

export type TipoPrograma = 'ss' | 'pp';

export interface Programa {
  id: string;
  tipo: TipoPrograma;
  clave: string;
  anio: number;
  nombre: string;
  institucion: string;
  dependencia: string;
  /** Tema */
  eje: string;
  area: string;
  objetivo: string;
  actividades: string[];
  disponibles: number;
  ocupados: number;
  modalidad: string[];
  turno: string[];
  /** "Lunes" a "Viernes" y "Fines de semana" */
  dias: string[];
  /** Separados con punto y coma */
  apoyos: string;
  poblacion: {
    edades: string[];
    /** null: SIASSyPP no lo dice */
    vulnerable: boolean | null;
  };
  competencias: string[];
  lugar: {
    entidad: string;
    municipio: string;
    colonia: string;
    tipo: string[];
    /** Dónde está el sitio, no de quién es el programa */
    enUNAM: boolean;
  };
  url: string;
}

export interface MetaProgramas {
  /** "2026-12-17" */
  fechaConsulta: string;
  total: number;
  totalPorTipo: Record<TipoPrograma, number>;
  anio: number;
  fuente: { nombre: string; url: string };
}

export interface DatosProgramas {
  /** De más a menos lugares disponibles */
  programas: Programa[];
  meta: MetaProgramas;
}

export interface FiltrosProgramas {
  tipo: '' | TipoPrograma;
  lugar: '' | 'facultad' | 'unam' | 'fuera';
  modalidad: string[];
  turno: string[];
  tema: string[];
  finDeSemana: boolean;
  apoyoEconomico: boolean;
}

export interface ResultadoBusqueda {
  id: string;
  /** Índice de la actividad que más se parece a la búsqueda */
  actividad: number | null;
  /** Va arriba; los demás, bajo "También podrían interesarte" */
  cercano: boolean;
}
