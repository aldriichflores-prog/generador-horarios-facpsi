import { useEffect, useMemo, useState } from 'react';
import { cargarVectores } from '../datos/cargarVectores.ts';
import { parecidosA, type Vectores } from '../logica/programas/vectores.ts';
import type { Programa } from '../tiposProgramas.ts';

/** Programas parecidos al del detalle. Los vectores bajan en segundo plano; mientras, o si faltan, va vacío. */
export function useParecidos(programa: Programa | undefined, programas: Programa[]): Programa[] {
  const [vectores, setVectores] = useState<Vectores | null>(null);
  const seNecesita = programa !== undefined;

  useEffect(() => {
    if (seNecesita) cargarVectores().then(setVectores, () => undefined); // sin vectores, no aparece la sección
  }, [seNecesita]);

  return useMemo(
    () => (programa && vectores ? parecidosA(programa, programas, vectores) : []),
    [programa, programas, vectores],
  );
}
