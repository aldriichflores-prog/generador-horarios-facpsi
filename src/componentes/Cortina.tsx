import { useState, type CSSProperties } from 'react';
import type { Modo } from '../tipos.ts';

export type Destino = Modo | 'programas' | 'portada';

const NOMBRES: Record<Exclude<Destino, 'portada'>, string> = {
  manual: 'Modo manual',
  auto: 'Modo automático',
  programas: 'Servicio social y prácticas',
};
const COLUMNAS = [0, 1, 2, 3, 4]; // una por cada día de la semana
const PAUSA = 10; // ms con la pantalla cubierta; los demás tiempos están en cortina.css

interface Props {
  /** A dónde se va. La cortina sube hacia la portada y baja hacia lo demás. */
  destino: Destino;
  /** La pantalla ya no se ve: es momento de cambiarla. */
  alCubrir: () => void;
  alTerminar: () => void;
}

/** Cinco columnas que tapan la pantalla mientras se cambia por otra. */
export default function Cortina({ destino, alCubrir, alTerminar }: Props) {
  const [fase, setFase] = useState<'cubre' | 'descubre'>('cubre');

  function alAcabarFase() {
    if (fase === 'descubre') {
      alTerminar();
      return;
    }
    alCubrir();
    // Espera a que se dibuje la pantalla nueva antes de mostrarla.
    requestAnimationFrame(() => setTimeout(() => setFase('descubre'), PAUSA));
  }

  return (
    <div className={`cortina cortina--${destino} cortina--${fase}`} aria-hidden="true">
      {COLUMNAS.map((i) => (
        <div
          key={i}
          className="cortina__columna"
          style={{ '--orden': i } as CSSProperties}
          onAnimationEnd={i === COLUMNAS.length - 1 ? alAcabarFase : undefined}
        ></div>
      ))}
      {destino !== 'portada' && (
        <div className="cortina__nombre">
          <span>{NOMBRES[destino]}</span>
        </div>
      )}
    </div>
  );
}
