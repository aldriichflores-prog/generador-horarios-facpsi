import { useEffect, useMemo, useRef, useState } from 'react';
import { useExplorador } from '../../ganchos/useExplorador.ts';
import { useMedia } from '../../ganchos/useMedia.ts';
import { useParecidos } from '../../ganchos/useParecidos.ts';
import { abrirPrograma, cerrarPrograma } from '../../ganchos/useRuta.ts';
import { idsRepetidos } from '../../logica/programas/textos.ts';
import type { DatosProgramas, FiltrosProgramas } from '../../tiposProgramas.ts';
import Ayuda from './Ayuda.tsx';
import Barra from './Barra.tsx';
import Buscador from './Buscador.tsx';
import Detalle from './Detalle.tsx';
import Filtros from './Filtros.tsx';
import Resultados from './Resultados.tsx';

const DURACION_AVISO = 2400;

interface Props {
  datos: DatosProgramas;
  /** Programa que pide la dirección, o null */
  id: string | null;
}

/** Buscador de programas. En computadora, filtros, resultados y detalle se ven juntos. */
export default function Explorador({ datos, id }: Props) {
  const { programas, meta } = datos;
  const explorador = useExplorador(programas);
  const { porId, lista, busqueda, pendiente, verGuardados } = explorador;
  const buscado = pendiente || busqueda?.texto || '';
  // Los mismos anchos que programas.css
  const esEstrecha = useMedia('(max-width: 1180px)'); // el detalle va encima
  const esCelular = useMedia('(max-width: 760px)'); // y los filtros también
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const [aviso, setAviso] = useState('');
  const pantalla = useRef<HTMLDivElement>(null);
  const listado = useRef<HTMLDivElement>(null);
  const detalle = useRef<HTMLElement>(null);
  const botonRegresar = useRef<HTMLButtonElement>(null);
  const botonFiltros = useRef<HTMLButtonElement>(null);
  const botonCerrarFiltros = useRef<HTMLButtonElement>(null);

  const repetidos = useMemo(() => idsRepetidos(programas), [programas]);
  const elegido = id ? porId.get(id) : undefined;
  const programa = elegido ?? lista[0]?.programa; // sin elegir, en computadora se ve el primero
  const detalleEncima = esEstrecha && elegido !== undefined;
  const filtrosEncima = esCelular && filtrosAbiertos && !detalleEncima;
  const hayEncima = detalleEncima || filtrosEncima;
  const actividad = lista.find((r) => r.programa === programa)?.actividad ?? null;
  const seVeDetalle = !esEstrecha || detalleEncima;
  const parecidos = useParecidos(seVeDetalle ? programa : undefined, programas);

  useEffect(() => {
    if (!aviso) return undefined;
    const espera = setTimeout(() => setAviso(''), DURACION_AVISO);
    return () => clearTimeout(espera);
  }, [aviso]);

  useEffect(() => {
    if (id && !porId.has(id)) setAviso('Ese programa ya no aparece en SIASSyPP');
  }, [id, porId]);

  // Los resultados llegan después de buscar: la lista nueva se muestra desde arriba.
  useEffect(subir, [busqueda]);

  // El foco entra a lo que se abre encima y regresa a donde estaba.
  useEffect(() => {
    if (!detalleEncima) return undefined;
    botonRegresar.current?.focus();
    return () => document.getElementById(`programa-${id}`)?.focus({ preventScroll: true });
  }, [detalleEncima, id]);
  useEffect(() => {
    if (!filtrosEncima) return undefined;
    botonCerrarFiltros.current?.focus();
    return () => botonFiltros.current?.focus({ preventScroll: true });
  }, [filtrosEncima]);

  useEffect(() => {
    if (!hayEncima || ayuda) return undefined; // la ayuda se cierra sola con Escape
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (detalleEncima) cerrarPrograma();
      else setFiltrosAbiertos(false);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [hayEncima, detalleEncima, ayuda]);

  /** Al cambiar la lista se empieza desde arriba y sin programa elegido. */
  function empezarLista() {
    if (id) cerrarPrograma();
    subir();
  }
  function subir() {
    if (listado.current) listado.current.scrollTop = 0;
    if (pantalla.current) pantalla.current.scrollTop = 0; // en celular se desplaza todo
  }

  function buscar(texto: string) {
    explorador.buscar(texto);
    empezarLista();
  }
  function filtrar(cambios: Partial<FiltrosProgramas>) {
    explorador.filtrar(cambios);
    empezarLista();
  }
  function abrirParecido(cual: string) {
    abrirPrograma(cual, false); // Atrás sigue regresando a la lista
    detalle.current?.focus();
  }
  function guardar(cual: string) {
    const estaba = explorador.estaGuardado(cual);
    const conservado = explorador.alternarGuardado(cual);
    if (!conservado) setAviso('Tu navegador no permite guardar programas');
    else setAviso(estaba ? 'Programa quitado de guardados' : 'Programa guardado');
  }

  return (
    <div className={buscado || verGuardados ? 'programas programas--buscando' : 'programas'} ref={pantalla}>
      <Barra
        inert={hayEncima}
        guardados={explorador.totalGuardados}
        verGuardados={verGuardados}
        alVerGuardados={() => {
          explorador.alternarVerGuardados();
          empezarLista();
        }}
        alAyudar={() => setAyuda(true)}
      />
      <Buscador inert={hayEncima} buscado={verGuardados ? '' : buscado} alBuscar={buscar} />
      <main className="pg-columnas">
        <Filtros
          abierto={filtrosEncima}
          inert={detalleEncima}
          programas={explorador.base}
          filtros={explorador.filtros}
          total={lista.length}
          alFiltrar={filtrar}
          alCerrar={() => setFiltrosAbiertos(false)}
          botonCerrar={botonCerrarFiltros}
        />
        <Resultados
          inert={hayEncima}
          explorador={explorador}
          activo={programa?.id}
          repetidos={repetidos}
          meta={meta}
          listado={listado}
          botonFiltros={botonFiltros}
          alFiltrar={filtrar}
          alAbrirFiltros={() => setFiltrosAbiertos(true)}
          alAbrir={(cual) => abrirPrograma(cual, esEstrecha && !id)}
          alGuardar={guardar}
        />
        {detalleEncima && <div className="pg-velo" onClick={cerrarPrograma}></div>}
        <section
          className={detalleEncima ? 'pg-detalle pg-detalle--encima' : 'pg-detalle'}
          aria-label="Detalle del programa"
          inert={filtrosEncima}
          tabIndex={-1}
          ref={detalle}
        >
          {programa && (
            <Detalle
              key={programa.id}
              programa={programa}
              actividad={actividad}
              parecidos={parecidos}
              guardado={explorador.estaGuardado(programa.id)}
              botonRegresar={botonRegresar}
              alRegresar={cerrarPrograma}
              alAbrirParecido={abrirParecido}
              alGuardar={() => guardar(programa.id)}
            />
          )}
        </section>
      </main>
      {ayuda && <Ayuda meta={meta} alCerrar={() => setAyuda(false)} />}
      <div role="status">{aviso && <div className="pg-aviso">{aviso}</div>}</div>
    </div>
  );
}
