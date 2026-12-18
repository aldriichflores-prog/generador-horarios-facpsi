import { irAPortada } from '../../ganchos/useRuta.ts';
import Icono from './Iconos.tsx';

interface Props {
  inert: boolean;
  guardados: number;
  verGuardados: boolean;
  alVerGuardados: () => void;
  alAyudar: () => void;
}

export default function Barra({ inert, guardados, verGuardados, alVerGuardados, alAyudar }: Props) {
  return (
    <header className="pg-barra" inert={inert}>
      <button type="button" className="pg-marca" aria-label="Volver a la portada de SADA" onClick={irAPortada}>
        <Icono nombre="regresar" grosor={2.4} />
        <svg width="24" height="24" viewBox="0 0 34 34" aria-hidden="true">
          <path
            d="M2 4h6v11a5 5 0 0 0 5 5h1V2h6v18h1a5 5 0 0 0 5-5V4h6v12a10 10 0 0 1-10 10h-2v6h-6v-6h-2A10 10 0 0 1 2 16z"
            fill="#F2BE3A"
          />
        </svg>
        <span>SADA</span>
      </button>
      <span className="pg-seccion">Servicio social y prácticas</span>
      <button
        type="button"
        className="pg-barra__boton"
        aria-label={guardados ? `Guardados: ${guardados}` : 'Guardados'}
        aria-pressed={verGuardados}
        onClick={alVerGuardados}
      >
        <Icono nombre="guardar" />
        <span className="pg-barra__texto">Guardados</span>
        {guardados > 0 && <b>{guardados}</b>}
      </button>
      <button type="button" className="pg-barra__boton" aria-label="¿Cómo funciona?" onClick={alAyudar}>
        <span className="pg-barra__texto pg-barra__ayuda">¿Cómo funciona?</span>
        <span className="pg-barra__signo" aria-hidden="true">
          ?
        </span>
      </button>
    </header>
  );
}
