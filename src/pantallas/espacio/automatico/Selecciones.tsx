import { bordeDe } from '../../../logica/colores.ts';
import { contarPosibilidades } from '../../../logica/generador.ts';
import { nombreMateria, nombreProfesor, plural } from '../../../logica/nombres.ts';
import type { Bolsa, Curso } from '../../../tipos.ts';

interface Props {
  bolsa: Bolsa;
  /** Materia → color */
  colorDe: (asignatura: string) => string;
  alQuitar: (asignatura: string) => void;
  alDesmarcar: (curso: Curso) => void;
  alVaciar: () => void;
  alGenerar: () => void;
}

/** Paso 3 del modo automático: lo que entrará al generador. */
export default function Selecciones({ bolsa, colorDe, alQuitar, alDesmarcar, alVaciar, alGenerar }: Props) {
  const materias = Object.entries(bolsa);
  const creditos = materias.reduce((suma, [, grupos]) => suma + grupos[0].creditos, 0);
  const combinaciones = contarPosibilidades(bolsa);

  return (
    <section className="panel panel--horario" aria-label="Mis selecciones">
      <div className="panel__cabeza">
        <div>
          <h2 className="panel__titulo">
            <span className="solo-ancho">3. </span>Mis selecciones
          </h2>
          {materias.length > 0 && (
            <p className="panel__detalle">
              {plural(materias.length, 'materia', 'materias')} · {creditos} créditos.{' '}
              {combinaciones > 1
                ? `Se revisarán ${combinaciones.toLocaleString('es-MX')} combinaciones.`
                : 'Marca más profesores para tener más opciones.'}
            </p>
          )}
        </div>
        <div className="botones">
          {materias.length > 0 && (
            <button type="button" className="boton" onClick={alVaciar}>
              Vaciar
            </button>
          )}
          <button type="button" className="boton boton--principal solo-ancho" disabled={!materias.length} onClick={alGenerar}>
            Generar horarios
          </button>
        </div>
      </div>
      {!materias.length && (
        <p className="vacio">
          Abre una materia y marca a todos los profesores que te gusten. Aquí se irán juntando.
        </p>
      )}
      {materias.map(([materia, grupos]) => (
        <article key={materia} className="seleccion">
          <span className="punto" style={{ background: colorDe(materia), borderColor: bordeDe(colorDe(materia)) }}></span>
          <div>
            <h3>{nombreMateria(materia)}</h3>
            <div className="fichas">
              {grupos.map((g) => (
                <button key={g.id_unico} type="button" className="ficha" title="Quitar" onClick={() => alDesmarcar(g)}>
                  {g.grupo} · {nombreProfesor(g)} <i className="bi bi-x" aria-hidden="true"></i>
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="icono" aria-label={`Quitar ${nombreMateria(materia)}`} onClick={() => alQuitar(materia)}>
            <i className="bi bi-x-lg"></i>
          </button>
        </article>
      ))}
    </section>
  );
}
