import { plural } from '../../../logica/nombres.ts';
import type { Filtros as Valores } from '../../../tipos.ts';

export const FILTROS_INICIALES: Valores = { orden: 'dias', turno: '', diasLibres: [], profesores: [] };

export const cuantosFiltros = (f: Valores) => (f.turno ? 1 : 0) + f.diasLibres.length + f.profesores.length;

type Pares<T> = [valor: T, nombre: string][];
const ORDENES: Pares<Valores['orden']> = [['dias', 'Menos días'], ['creditos', 'Más créditos'], ['huecos', 'Menos horas libres']];
const TURNOS: Pares<Valores['turno']> = [['', 'Cualquiera'], ['matutino', 'Matutino'], ['vespertino', 'Vespertino']];
const DIAS: Pares<string> = [
  ['LUNES', 'Lun'], ['MARTES', 'Mar'], ['MIERCOLES', 'Mié'], ['JUEVES', 'Jue'], ['VIERNES', 'Vie'], ['SABADO', 'Sáb'],
];

interface Props {
  filtros: Valores;
  alCambiar: (filtros: Valores) => void;
  profesores: string[];
  /** Horarios que cumplen los filtros */
  total: number;
  /** En celular, los filtros son una hoja que se cierra */
  alCerrar: () => void;
}

export default function Filtros({ filtros, alCambiar, profesores, total, alCerrar }: Props) {
  const cambiar = (cambio: Partial<Valores>) => alCambiar({ ...filtros, ...cambio });
  const { diasLibres, profesores: elegidos } = filtros;

  return (
    <div className="filtros">
      <div className="panel__cabeza solo-celular">
        <h2 className="panel__titulo">Filtros</h2>
        <button type="button" className="icono" aria-label="Cerrar" onClick={alCerrar}>
          <i className="bi bi-x-lg"></i>
        </button>
      </div>
      <Grupo titulo="Ordenar por" opciones={ORDENES} elegida={(v) => filtros.orden === v} alElegir={(orden) => cambiar({ orden })} />
      <Grupo titulo="Turno" opciones={TURNOS} elegida={(v) => filtros.turno === v} alElegir={(turno) => cambiar({ turno })} />
      <Grupo
        titulo="Días sin clase"
        opciones={DIAS}
        elegida={(d) => diasLibres.includes(d)}
        alElegir={(d) =>
          cambiar({ diasLibres: diasLibres.includes(d) ? diasLibres.filter((x) => x !== d) : [...diasLibres, d] })
        }
      />
      <div>
        <label className="filtros__titulo" htmlFor="filtro-profesor">
          Con este profesor
        </label>
        <select
          id="filtro-profesor"
          value=""
          onChange={(e) => e.target.value && cambiar({ profesores: [...elegidos, e.target.value] })}
        >
          <option value="">{elegidos.length ? 'Agregar otro' : 'Cualquiera'}</option>
          {profesores
            .filter((p) => !elegidos.includes(p))
            .map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
        </select>
        {elegidos.length > 0 && (
          <div className="fichas">
            {elegidos.map((p) => (
              <button
                key={p}
                type="button"
                className="ficha ficha--activa"
                title="Quitar filtro"
                onClick={() => cambiar({ profesores: elegidos.filter((x) => x !== p) })}
              >
                {p} <i className="bi bi-x" aria-hidden="true"></i>
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" className="boton boton--principal solo-celular" onClick={alCerrar}>
        Ver {plural(total, 'horario', 'horarios')}
      </button>
    </div>
  );
}

interface PropsGrupo<T> {
  titulo: string;
  opciones: Pares<T>;
  elegida: (valor: T) => boolean;
  alElegir: (valor: T) => void;
}

function Grupo<T extends string>({ titulo, opciones, elegida, alElegir }: PropsGrupo<T>) {
  return (
    <div role="group" aria-label={titulo}>
      <h3 className="filtros__titulo">{titulo}</h3>
      <div className={`filtros__opciones filtros__opciones--${opciones.length}`}>
        {opciones.map(([valor, nombre]) => (
          <button key={valor} type="button" className="opcion" aria-pressed={elegida(valor)} onClick={() => alElegir(valor)}>
            {nombre}
          </button>
        ))}
      </div>
    </div>
  );
}
