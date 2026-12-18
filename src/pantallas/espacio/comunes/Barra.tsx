import { PERIODO } from '../../../datos/config.ts';
import { SEMESTRES } from '../../../datos/semestres.ts';
import type { Modo } from '../../../tipos.ts';

const MODOS: [Modo, string][] = [['manual', 'Manual'], ['auto', 'Automático']];

interface Props {
  semestre: string;
  alCambiarSemestre: (semestre: string) => void;
  modo: Modo;
  alCambiarModo: (modo: Modo) => void;
  alSalir: () => void;
  alAyudar: () => void;
}

export default function Barra({ semestre, alCambiarSemestre, modo, alCambiarModo, alSalir, alAyudar }: Props) {
  return (
    <header className="barra">
      <button type="button" className="barra__marca" onClick={alSalir} title="Volver a elegir modo">
        <i className="bi bi-arrow-left" aria-hidden="true"></i> SADA
      </button>
      <span className="barra__periodo">Oferta {PERIODO}</span>
      <select
        className="barra__semestre"
        aria-label="Ver oferta de"
        value={semestre}
        onChange={(e) => alCambiarSemestre(e.target.value)}
      >
        {SEMESTRES.map(([valor, nombre]) => (
          <option key={valor} value={valor}>
            {nombre}
          </option>
        ))}
      </select>
      <nav className="barra__modos" aria-label="Modo">
        {MODOS.map(([clave, nombre]) => (
          <button key={clave} type="button" aria-pressed={modo === clave} onClick={() => alCambiarModo(clave)}>
            {nombre}
          </button>
        ))}
      </nav>
      <button type="button" className="barra__ayuda" onClick={alAyudar} aria-label="¿Cómo funciona?">
        <span>¿Cómo funciona?</span>
        <i className="bi bi-question-lg" aria-hidden="true"></i>
      </button>
    </header>
  );
}
