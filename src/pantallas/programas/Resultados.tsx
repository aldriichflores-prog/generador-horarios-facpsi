import type { RefObject } from 'react';
import type { Resultado, useExplorador } from '../../ganchos/useExplorador.ts';
import { contarOpcion } from '../../logica/programas/filtros.ts';
import { plural } from '../../logica/nombres.ts';
import type { FiltrosProgramas, MetaProgramas } from '../../tiposProgramas.ts';
import Icono from './Iconos.tsx';
import NotaFuente from './NotaFuente.tsx';
import { filtrosActivos } from './opciones.ts';
import Tarjeta from './Tarjeta.tsx';

const TIPOS: [FiltrosProgramas['tipo'], string][] = [['', 'Todos'], ['ss', 'Servicio social'], ['pp', 'Prácticas']];
const enProgramas = (n: number) => plural(n, 'programa', 'programas');

interface Props {
  inert: boolean;
  explorador: ReturnType<typeof useExplorador>;
  /** Id del programa que se ve en el detalle */
  activo: string | undefined;
  /** Ids de los que necesitan su clave para distinguirse */
  repetidos: Set<string>;
  meta: MetaProgramas;
  listado: RefObject<HTMLDivElement | null>;
  botonFiltros: RefObject<HTMLButtonElement | null>;
  alFiltrar: (cambios: Partial<FiltrosProgramas>) => void;
  alAbrirFiltros: () => void;
  alAbrir: (id: string) => void;
  alGuardar: (id: string) => void;
}

export default function Resultados(props: Props) {
  const { explorador, activo, repetidos, meta, alFiltrar, alAbrir, alGuardar } = props;
  const { lista, visibles, filtros, busqueda, pendiente, verGuardados, desaparecidos } = explorador;
  const activos = filtrosActivos(filtros);
  const otros = visibles.filter((r) => !r.cercano);

  let titulo = enProgramas(lista.length);
  let subtitulo = 'Primero los que tienen más lugares';
  if (verGuardados) {
    subtitulo = titulo;
    titulo = 'Guardados';
  } else if (pendiente) {
    titulo = 'Buscando…';
    subtitulo = '\u00a0'; // conserva el renglón
  } else if (busqueda) {
    titulo = plural(lista.length, 'resultado', 'resultados');
    subtitulo = busqueda.porSignificado ? 'Los más parecidos van primero' : 'Búsqueda por palabras';
  }
  const esperando = pendiente !== '' && !verGuardados;

  const tarjeta = ({ programa, actividad }: Resultado) => (
    <Tarjeta
      key={programa.id}
      programa={programa}
      coincidencia={actividad === null ? undefined : programa.actividades[actividad]}
      conClave={repetidos.has(programa.id)}
      activa={programa.id === activo}
      guardado={explorador.estaGuardado(programa.id)}
      alAbrir={() => alAbrir(programa.id)}
      alGuardar={() => alGuardar(programa.id)}
    />
  );

  return (
    <section className="pg-resultados" aria-label="Resultados" inert={props.inert}>
      <div className="pg-resultados__titulo">
        <div>
          <h2 aria-live="polite">{titulo}</h2>
          <p>{subtitulo}</p>
        </div>
        <div className="pg-tipos" role="group" aria-label="Tipo de programa">
          {TIPOS.map(([tipo, nombre]) => (
            <button key={tipo} type="button" aria-pressed={filtros.tipo === tipo} onClick={() => alFiltrar({ tipo })}>
              {nombre}{' '}
              <small>{contarOpcion(explorador.base, filtros, 'tipo', tipo).toLocaleString('es-MX')}</small>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="pg-boton pg-boton--borde pg-celular"
          ref={props.botonFiltros}
          onClick={props.alAbrirFiltros}
        >
          <Icono nombre="filtros" />
          Filtros {activos.length > 0 && <b>{activos.length}</b>}
        </button>
      </div>

      {activos.length > 0 && (
        <div className="pg-activos">
          {activos.map(({ nombre, quitar }) => (
            <button key={nombre} type="button" aria-label={`Quitar filtro: ${nombre}`} onClick={() => alFiltrar(quitar)}>
              {nombre}
              <Icono nombre="cerrar" lado={14} grosor={2.6} />
            </button>
          ))}
        </div>
      )}

      <div
        className={esperando ? 'pg-lista pg-lista--esperando' : 'pg-lista'}
        aria-busy={esperando}
        ref={props.listado}
      >
        {verGuardados && desaparecidos > 0 && (
          <div className="pg-desaparecidos">
            <p>
              {plural(desaparecidos, 'programa guardado', 'programas guardados')} ya no{' '}
              {desaparecidos === 1 ? 'aparece' : 'aparecen'} en SIASSyPP
            </p>
            <button type="button" className="pg-enlace" onClick={explorador.quitarDesaparecidos}>
              Quitar de guardados
            </button>
          </div>
        )}
        {visibles.filter((r) => r.cercano).map(tarjeta)}
        {otros.length > 0 && (
          <>
            <h3>También podrían interesarte</h3>
            {otros.map(tarjeta)}
          </>
        )}
        {lista.length === 0 && <SinResultados sinGuardados={verGuardados && explorador.totalGuardados === 0} />}
        {lista.length > visibles.length && (
          <button type="button" className="pg-boton pg-boton--borde pg-lista__mas" onClick={explorador.verMas}>
            Ver más
          </button>
        )}
        <NotaFuente meta={meta} />
      </div>
    </section>
  );
}

function SinResultados({ sinGuardados }: { sinGuardados: boolean }) {
  return (
    <div className="pg-nada">
      <b>{sinGuardados ? 'Todavía no guardas programas.' : 'Ningún programa coincide.'}</b>
      <p>
        {sinGuardados
          ? 'Usa el marcador de cada programa para compararlos aquí.'
          : 'Prueba con otras palabras o quita algún filtro.'}
      </p>
    </div>
  );
}
