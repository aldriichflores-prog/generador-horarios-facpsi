import { useMemo } from 'react';
import { analizarConflictos } from '../../../logica/generador.ts';
import { nombreMateria, plural } from '../../../logica/nombres.ts';
import type { CorridaGuardada } from '../../../ganchos/useGenerador.ts';

interface Props {
  corrida: CorridaGuardada;
  /** Quita la materia y vuelve a generar */
  alQuitar: (asignatura: string) => void;
  alVolver: () => void;
}

/** Cuando ninguna combinación es posible: qué materia quitar para resolverlo. */
export default function SinHorarios({ corrida, alQuitar, alVolver }: Props) {
  const { bolsa, actividades } = corrida;
  const sugerencias = useMemo(
    () => (Object.keys(bolsa).length > 1 ? analizarConflictos(bolsa, actividades) : []),
    [bolsa, actividades],
  );

  return (
    <main className="sin-horarios">
      <h1>Ningún horario cabe con esta selección</h1>
      <p>Los grupos que marcaste se enciman entre sí o con tus actividades.</p>
      {sugerencias.length ? (
        <>
          <h2>Se resuelve si quitas una de estas materias</h2>
          {sugerencias.slice(0, 4).map(({ ignorada, validas }) => (
            <div key={ignorada} className="sin-horarios__opcion">
              <span>
                <b>{nombreMateria(ignorada)}</b>
                <small>Se abren {validas >= 100 ? 'más de 100 horarios' : plural(validas, 'horario', 'horarios')}</small>
              </span>
              <button type="button" className="boton" onClick={() => alQuitar(ignorada)}>
                Quitar
              </button>
            </div>
          ))}
        </>
      ) : (
        <p className="nota">
          Hay varios traslapes a la vez. Marca más profesores por materia o quita alguna actividad extra.
        </p>
      )}
      <button type="button" className="boton boton--principal" onClick={alVolver}>
        Marcar más profesores
      </button>
    </main>
  );
}
