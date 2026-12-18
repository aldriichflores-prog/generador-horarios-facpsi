import { useMemo, useRef, useState } from 'react';
import { buscarProgramas, type Busqueda } from '../datos/buscarProgramas.ts';
import { escribirGuardados, leerGuardados } from '../datos/guardados.ts';
import { pasaFiltros, SIN_FILTROS } from '../logica/programas/filtros.ts';
import type { FiltrosProgramas, Programa, ResultadoBusqueda } from '../tiposProgramas.ts';

const POR_PAGINA = 20;

export interface Resultado extends Omit<ResultadoBusqueda, 'id'> {
  programa: Programa;
}

const sinBuscar = (programa: Programa): Resultado => ({ programa, actividad: null, cercano: true });

/** Búsqueda, filtros y guardados de la sección de programas. */
export function useExplorador(programas: Programa[]) {
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null); // la que se muestra
  const [pendiente, setPendiente] = useState(''); // la que está en camino
  const ultima = useRef(0); // para descartar la respuesta de una búsqueda anterior
  const [filtros, setFiltros] = useState<FiltrosProgramas>(SIN_FILTROS);
  const [verGuardados, setVerGuardados] = useState(false);
  const [guardados, setGuardados] = useState(leerGuardados);
  const [limite, setLimite] = useState(POR_PAGINA);

  const porId = useMemo(() => new Map(programas.map((p) => [p.id, p])), [programas]);
  const vigentes = useMemo(() => guardados.flatMap((id) => porId.get(id) ?? []), [guardados, porId]);

  /** Antes de los filtros */
  const base = useMemo<Resultado[]>(() => {
    if (verGuardados) return vigentes.map(sinBuscar);
    if (!busqueda) return programas.map(sinBuscar);
    return busqueda.resultados.map(({ id, ...r }) => ({ ...r, programa: porId.get(id)! }));
  }, [verGuardados, vigentes, busqueda, programas, porId]);
  const programasBase = useMemo(() => base.map((r) => r.programa), [base]);
  const lista = useMemo(() => base.filter((r) => pasaFiltros(r.programa, filtros)), [base, filtros]);

  function cambiarGuardados(nuevos: string[]): boolean {
    setGuardados(nuevos);
    return escribirGuardados(nuevos);
  }

  return {
    porId,
    /** Programas sobre los que cuentan los filtros */
    base: programasBase,
    lista,
    visibles: lista.slice(0, limite),
    verMas: () => setLimite(limite + POR_PAGINA),

    busqueda,
    /** Texto que se está buscando, o vacío. Mientras tanto se conserva la lista anterior. */
    pendiente,
    async buscar(entrada: string) {
      const texto = entrada.trim();
      const turno = ++ultima.current;
      setVerGuardados(false);
      setPendiente(texto);
      const nueva = texto ? await buscarProgramas(texto, programas) : null;
      if (turno !== ultima.current) return;
      setBusqueda(nueva);
      setPendiente('');
      setLimite(POR_PAGINA);
    },

    filtros,
    filtrar(cambios: Partial<FiltrosProgramas>) {
      setFiltros({ ...filtros, ...cambios });
      setLimite(POR_PAGINA);
    },

    verGuardados,
    alternarVerGuardados() {
      if (!verGuardados) setFiltros(SIN_FILTROS);
      setVerGuardados(!verGuardados);
      setLimite(POR_PAGINA);
    },
    estaGuardado: (id: string) => guardados.includes(id),
    totalGuardados: vigentes.length,
    /** Guardados que ya no vienen en los datos */
    desaparecidos: guardados.length - vigentes.length,
    quitarDesaparecidos: () => cambiarGuardados(vigentes.map((p) => p.id)),
    /** Devuelve false si el navegador no lo pudo conservar. */
    alternarGuardado: (id: string) =>
      cambiarGuardados(guardados.includes(id) ? guardados.filter((x) => x !== id) : [...guardados, id]),
  };
}
