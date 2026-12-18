import { useEffect, useMemo, useState } from 'react';
import { analiticas } from '../../../datos/analiticas.ts';
import { coloresDeOpcion } from '../../../logica/colores.ts';
import { MAX_RESULTADOS } from '../../../logica/generador.ts';
import { nombreProfesor, plural } from '../../../logica/nombres.ts';
import { filtrarYOrdenar, profesoresEnResultados } from '../../../logica/resultados.ts';
import Filtros, { cuantosFiltros, FILTROS_INICIALES } from './Filtros.tsx';
import Lista from '../comunes/Lista.tsx';
import Semana from '../comunes/Semana.tsx';
import { MenuDescarga, SelectorVista, type Vista } from '../comunes/Controles.tsx';
import { useDescarga } from '../comunes/useDescarga.tsx';
import type { CorridaGuardada } from '../../../ganchos/useGenerador.ts';
import type { Curso, Resultado } from '../../../tipos.ts';

const POR_PAGINA = 50;

const resumen = ({ dias, creditos, huecos }: Resultado) =>
  `${plural(dias, 'día', 'días')} · ${creditos} créditos · ${huecos} h libres`;

interface Props {
  /** Con al menos un resultado */
  corrida: CorridaGuardada;
  alAjustar: (indice: number, horario: Curso[]) => void;
  alConfirmar: (horario: Curso[]) => void;
}

/** Horarios generados: filtros y lista a un lado, la opción elegida al otro. Usar con key={corrida.id}. */
export default function Opciones({ corrida, alAjustar, alConfirmar }: Props) {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [elegida, setElegida] = useState(0);
  const [mostradas, setMostradas] = useState(POR_PAGINA);
  const [vista, setVista] = useState<Vista>('semana');
  const [hojaFiltros, setHojaFiltros] = useState(false);
  const { resultados } = corrida;

  const profesores = useMemo(() => profesoresEnResultados(resultados, nombreProfesor), [resultados]);
  const lista = useMemo(() => filtrarYOrdenar(resultados, filtros), [resultados, filtros]);
  const opcion: Resultado | undefined = lista[elegida];
  const cursos = opcion?.cursos ?? [];
  const colores = coloresDeOpcion(cursos);
  const { descargar, descargando, hoja } = useDescarga({
    cursos, colores, modo: 'auto', archivo: `Horario_Opcion_${elegida + 1}`,
  });

  // Como antes: se registra el filtro inicial y cada cambio.
  useEffect(() => {
    analiticas.herramienta('auto_filter', {
      sort: filtros.orden,
      turno: filtros.turno,
      dias_libres: filtros.diasLibres,
      profesores_filtrados: filtros.profesores,
    });
  }, [filtros]);

  function filtrar(nuevos: typeof filtros) {
    setFiltros(nuevos);
    setElegida(0);
    setMostradas(POR_PAGINA);
  }

  const total =
    resultados.length >= MAX_RESULTADOS
      ? `Primeros ${MAX_RESULTADOS.toLocaleString('es-MX')} horarios`
      : plural(resultados.length, 'horario posible', 'horarios posibles');
  const activos = cuantosFiltros(filtros);

  return (
    <main className="paneles paneles--opciones">
      <section className="panel panel--opciones" aria-label="Opciones">
        <div className="panel__cabeza">
          <div>
            <h1 className="panel__titulo">{total}</h1>
            <p className="panel__detalle">
              {activos ? `${plural(lista.length, 'cumple', 'cumplen')} tus filtros` : 'Todos sin traslapes'}
            </p>
          </div>
          <button type="button" className="boton solo-celular" onClick={() => setHojaFiltros(true)}>
            Filtros{activos ? ` (${activos})` : ''}
          </button>
        </div>
        <div className={`hoja-filtros${hojaFiltros ? ' hoja-filtros--abierta' : ''}`}>
          <Filtros
            filtros={filtros}
            alCambiar={filtrar}
            profesores={profesores}
            total={lista.length}
            alCerrar={() => setHojaFiltros(false)}
          />
        </div>
        <div className="opciones solo-ancho">
          {lista.slice(0, mostradas).map((r, i) => (
            <button
              key={r.cursos.map((c) => c.id_unico).join()}
              type="button"
              className="fila"
              aria-pressed={i === elegida}
              onClick={() => setElegida(i)}
            >
              <span className="fila__texto">
                <b>Opción {i + 1}</b>
                <small>{resumen(r)}</small>
              </span>
            </button>
          ))}
          {lista.length > mostradas && (
            <button type="button" className="boton" onClick={() => setMostradas(mostradas + POR_PAGINA)}>
              Ver 50 más
            </button>
          )}
        </div>
      </section>

      <section className="panel panel--horario" aria-label="Horario de la opción">
        {opcion ? (
          <>
            <div className="herramientas">
              <div className="herramientas__par">
                <button type="button" className="boton boton--icono" aria-label="Opción anterior" disabled={elegida === 0} onClick={() => setElegida(elegida - 1)}>
                  <i className="bi bi-chevron-left"></i>
                </button>
                <button
                  type="button"
                  className="boton boton--icono"
                  aria-label="Opción siguiente"
                  disabled={elegida >= lista.length - 1}
                  onClick={() => {
                    setElegida(elegida + 1);
                    if (elegida + 1 >= mostradas) setMostradas(mostradas + POR_PAGINA);
                  }}
                >
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
              <div className="herramientas__opcion" aria-live="polite">
                <h2 className="panel__titulo">
                  Opción {elegida + 1} <span>de {lista.length.toLocaleString('es-MX')}</span>
                </h2>
                <p className="panel__detalle">{resumen(opcion)}</p>
              </div>
              <span className="espaciador"></span>
              <SelectorVista vista={vista} alCambiar={setVista} modo="auto" />
              <MenuDescarga descargando={descargando} alDescargar={descargar} />
              <div className="herramientas__cierre">
                <button type="button" className="boton" onClick={() => alAjustar(elegida, cursos)}>
                  Ajustar en manual
                </button>
                <button type="button" className="boton boton--principal" onClick={() => alConfirmar(cursos)}>
                  Mi opción principal
                </button>
              </div>
            </div>
            {vista === 'semana' ? (
              <div className="marco-semana">
                <Semana cursos={cursos} colores={colores} />
              </div>
            ) : (
              <Lista cursos={cursos} colores={colores} />
            )}
            {hoja}
          </>
        ) : (
          <div className="vacio">
            <p>Ningún horario cumple todos esos filtros.</p>
            <button type="button" className="boton" onClick={() => filtrar(FILTROS_INICIALES)}>
              Quitar filtros
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
