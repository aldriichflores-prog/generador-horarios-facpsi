import { useState } from 'react';
import { analiticas } from '../../datos/analiticas.ts';
import { sumarCreditos } from '../../logica/creditos.ts';
import { plural } from '../../logica/nombres.ts';
import Lista from './comunes/Lista.tsx';
import Semana from './comunes/Semana.tsx';
import { FORMATOS } from './comunes/Controles.tsx';
import { useDescarga } from './comunes/useDescarga.tsx';
import type { Colores, Curso, Modo } from '../../tipos.ts';

export interface HorarioFinal {
  /** Materias y actividades extra */
  cursos: Curso[];
  colores: Colores;
  modo: Modo;
}

interface Props extends HorarioFinal {
  alEditar: () => void;
  alEmpezarOtro: () => void;
}

/** Última pantalla: claves y grupos para inscribirse, descargas y encuesta. */
export default function Listo({ cursos, colores, modo, alEditar, alEmpezarOtro }: Props) {
  const { descargar, descargando, hoja } = useDescarga({ cursos, colores, modo });
  const materias = cursos.filter((c) => !c.esActividad);

  return (
    <main className="paneles paneles--listo">
      <section className="panel listo">
        <div>
          <h1>Tu horario está listo</h1>
          <p className="listo__resumen">
            {plural(materias.length, 'materia', 'materias')} · {sumarCreditos(materias)} créditos
          </p>
        </div>
        <p className="listo__aviso">
          Todavía no estás inscrito. Ten a la mano las claves y grupos, e inscríbete en los enlaces que
          proporciona la Facultad.
        </p>
        <Lista cursos={cursos} colores={colores} />
        <div className="listo__pie">
          <div>
            <h2>{descargando ? 'Preparando tu archivo…' : 'Descargar'}</h2>
            <div className="listo__formatos">
              {FORMATOS.map(([formato, nombre]) => (
                <button key={formato} type="button" className="boton" disabled={descargando} onClick={() => descargar(formato)}>
                  {nombre}
                </button>
              ))}
            </div>
          </div>
          <Encuesta />
        </div>
      </section>
      <section className="panel" aria-label="Mi semana">
        <Semana cursos={cursos} colores={colores} forma="corta" />
        <div className="botones listo__salidas">
          <button type="button" className="boton" onClick={alEditar}>
            Seguir editando
          </button>
          <button type="button" className="boton" onClick={alEmpezarOtro}>
            Empezar otro
          </button>
        </div>
      </section>
      {hoja}
    </main>
  );
}

function Encuesta() {
  const [enviada, setEnviada] = useState(0);
  const [sobre, setSobre] = useState(0);
  return (
    <div className="encuesta">
      <h2 aria-live="polite">
        {enviada ? '¡Gracias por tu opinión!' : '¿Qué tan satisfecho estás con esta página?'}
      </h2>
      <div onMouseLeave={() => setSobre(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className="icono"
            aria-label={plural(n, 'estrella', 'estrellas')}
            aria-pressed={n <= enviada}
            disabled={enviada > 0}
            onMouseEnter={() => setSobre(n)}
            onClick={() => {
              analiticas.satisfaccion(n);
              setEnviada(n);
            }}
          >
            <i className={`bi bi-star${n <= (enviada || sobre) ? '-fill' : ''}`}></i>
          </button>
        ))}
      </div>
    </div>
  );
}
