import { useEffect, useState } from 'react';
import { analiticas } from '../datos/analiticas.ts';
import { guardarConsentimiento, leerConsentimiento } from '../datos/consentimiento.ts';
import type { Decision } from '../tipos.ts';

/**
 * Arranca las analíticas solo si el alumno aceptó, y las detiene si cambia de opinión.
 * `enGenerador`: el registro es del generador de horarios, así que en otras pantallas no arranca.
 */
export function useConsentimiento(enGenerador: boolean) {
  const [decision, setDecision] = useState(leerConsentimiento);
  const [revisando, setRevisando] = useState(false);

  useEffect(() => {
    if (decision !== 'si') analiticas.detener();
    else if (enGenerador) analiticas.iniciar();
  }, [decision, enGenerador]);

  return {
    decision,
    preguntar: !decision || revisando,
    decidir(nueva: Decision) {
      guardarConsentimiento(nueva);
      setDecision(nueva);
      setRevisando(false);
    },
    volverAPreguntar: () => setRevisando(true),
  };
}
