import { useRef, useState } from 'react';
import { analiticas } from '../datos/analiticas.ts';
import { AVISO_POSIBILIDADES, contarPosibilidades, generarCombinaciones } from '../logica/generador.ts';
import type { Actividad, Bolsa, Corrida, EstadoAlumno, Progreso } from '../tipos.ts';

/** Una corrida junto con las selecciones que la produjeron. */
export interface CorridaGuardada extends Corrida {
  id: number;
  bolsa: Bolsa;
  actividades: Actividad[];
}

/** Corre el generador y guarda la última corrida. */
export function useGenerador(estado: EstadoAlumno) {
  const [corrida, setCorrida] = useState<CorridaGuardada | null>(null);
  const [progreso, setProgreso] = useState<Progreso | null>(null); // null cuando no está generando
  const cancelacion = useRef<AbortController>(null);

  /** @returns true si hay una corrida nueva para mostrar */
  async function generar(bolsa: Bolsa = estado.bolsa): Promise<boolean> {
    const { semestre } = estado;
    if (progreso) return false;
    if (!Object.keys(bolsa).length) {
      alert('Agrega materias primero.');
      return false;
    }
    const posibilidades = contarPosibilidades(bolsa);
    if (
      posibilidades > AVISO_POSIBILIDADES &&
      !confirm(
        `Se han detectado ${posibilidades.toLocaleString()} combinaciones posibles. Esto podría tardar. ¿Continuar?`,
      )
    ) {
      return false;
    }

    const cancelador = new AbortController();
    cancelacion.current = cancelador;
    setProgreso({ porcentaje: 0, validas: 0 });
    try {
      const { actividades } = estado;
      const nueva = await generarCombinaciones(bolsa, {
        actividades,
        alAvanzar: setProgreso,
        senal: cancelador.signal,
      });
      if (nueva.cancelado) return false;
      analiticas.generar({ bolsa, semestre, corrida: nueva });
      setCorrida({ ...nueva, id: Date.now(), bolsa, actividades });
      return true;
    } catch (e) {
      alert(e instanceof Error ? e.message : e);
      return false;
    } finally {
      setProgreso(null);
    }
  }

  return {
    corrida,
    progreso,
    generar,
    cancelar: () => cancelacion.current?.abort(),
  };
}
