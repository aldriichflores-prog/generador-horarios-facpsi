import { bordeDe } from '../../../logica/colores.ts';
import { nombreMateria, nombreProfesor, textoHorario } from '../../../logica/nombres.ts';
import { ordenarCursos } from '../../../logica/orden.ts';
import type { Colores, Curso } from '../../../tipos.ts';

interface Props {
  cursos: Curso[];
  colores: Colores;
  alQuitar?: (curso: Curso) => void;
}

/** Horario en forma de lista, por hora de la semana. */
export default function Lista({ cursos, colores, alQuitar }: Props) {
  if (!cursos.length) return <p className="vacio">Aún no has agregado materias.</p>;
  return (
    <table className="lista">
      <thead>
        <tr>
          <th scope="col">Materia y profesor</th>
          <th scope="col">Clave</th>
          <th scope="col">Grupo</th>
          <th scope="col">Horario</th>
          <th scope="col">Créditos</th>
          {alQuitar && <th scope="col" aria-label="Quitar"></th>}
        </tr>
      </thead>
      <tbody>
        {ordenarCursos(cursos, 'cronologico').map((c) => {
          const nombre = c.esActividad ? c.asignatura : nombreMateria(c.asignatura);
          const color = c.esActividad ? '#ECEEF2' : colores[c.id_unico];
          return (
            <tr key={c.id_unico}>
              <th scope="row">
                <span className="punto" style={{ background: color, borderColor: bordeDe(color) }}></span>
                <span>
                  {nombre}
                  <small>{nombreProfesor(c)}</small>
                </span>
              </th>
              <td data-titulo="Clave">{c.clave}</td>
              <td data-titulo="Grupo">{c.grupo}</td>
              <td className="lista__hora">{textoHorario(c)}</td>
              <td data-titulo="Créditos">{c.esActividad ? '-' : c.creditos}</td>
              {alQuitar && (
                <td className="lista__quitar">
                  <button type="button" className="icono" aria-label={`Quitar ${nombre}`} onClick={() => alQuitar(c)}>
                    <i className="bi bi-x-lg"></i>
                  </button>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
