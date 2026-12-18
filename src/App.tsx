import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import AvisoPrivacidad from './componentes/AvisoPrivacidad.tsx';
import CargaProgramas, { ErrorProgramas } from './componentes/CargaProgramas.tsx';
import Cortina, { type Destino } from './componentes/Cortina.tsx';
import EnviosSimulados from './componentes/desarrollo/EnviosSimulados.tsx';
import Espacio from './pantallas/espacio/Espacio.tsx';
import Portada from './pantallas/portada/Portada.tsx';
import PortadaCargando from './pantallas/portada/PortadaCargando.tsx';
import { analiticas } from './datos/analiticas.ts';
import { cargarOferta } from './datos/cargarOferta.ts';
import { ENVIO_REAL } from './datos/supabase.ts';
import { useConsentimiento } from './ganchos/useConsentimiento.ts';
import { useHorarios } from './ganchos/useHorarios.ts';
import { useRuta } from './ganchos/useRuta.ts';
import { filtrarPorSemestre } from './logica/oferta.ts';
import type { Curso, Modo } from './tipos.ts';

const Programas = lazy(() => import('./pantallas/programas/Programas.tsx'));

// Para revisar las analíticas: agrega ?envios a la dirección. Nunca aparece en el sitio publicado.
const VER_ENVIOS = !ENVIO_REAL && new URLSearchParams(window.location.search).has('envios');

/** Cambio de pantalla en curso, detrás de la cortina */
interface Cambio {
  destino: Destino;
  hacer: () => void;
}

export default function App() {
  const { enProgramas, id } = useRuta();
  const [oferta, setOferta] = useState<Curso[] | null>(null);
  const [error, setError] = useState(false);
  const [modo, setModo] = useState<Modo | null>(null); // null: portada
  const [viendoProgramas, setViendoProgramas] = useState(enProgramas);
  const [cambio, setCambio] = useState<Cambio | null>(null);
  const cambiando = useRef(false); // al momento, para ignorar un segundo clic
  // Desde la sección de programas no se registra nada.
  const consentimiento = useConsentimiento(oferta !== null && !viendoProgramas);

  useEffect(() => {
    cargarOferta().then(setOferta, (e) => {
      console.error(e);
      setError(true);
    });
  }, []);

  /** Cambia de pantalla con la cortina, o directo si el alumno pidió menos movimiento. */
  function pasarA(destino: Destino, hacer: () => void) {
    if (cambiando.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cambiarPantalla(hacer);
      return;
    }
    cambiando.current = true;
    setCambio({ destino, hacer });
  }

  // La dirección cambió, por un clic o por el botón Atrás: la pantalla la sigue.
  useEffect(() => {
    if (cambio || enProgramas === viendoProgramas) return undefined;
    const espera = setTimeout(() =>
      pasarA(enProgramas ? 'programas' : 'portada', () => {
        setViendoProgramas(enProgramas);
        setModo(null);
      }),
    );
    return () => clearTimeout(espera);
  }, [cambio, enProgramas, viendoProgramas]);

  return (
    <>
      {/* Se queda montado para no perder el horario al visitar los programas. */}
      {oferta && (
        <Generador
          oferta={oferta}
          oculto={viendoProgramas}
          modo={modo}
          alCambiarModo={setModo}
          consentimiento={consentimiento}
          pasarA={pasarA}
        />
      )}
      {!oferta && !viendoProgramas && <PortadaCargando error={error} />}
      {viendoProgramas && (
        <ErrorProgramas>
          <Suspense fallback={<CargaProgramas />}>
            <Programas id={id} />
          </Suspense>
        </ErrorProgramas>
      )}
      {consentimiento.preguntar && (oferta || viendoProgramas) && (
        <AvisoPrivacidad alDecidir={consentimiento.decidir} />
      )}
      {cambio && (
        <Cortina
          destino={cambio.destino}
          alCubrir={() => cambiarPantalla(cambio.hacer)}
          alTerminar={() => {
            cambiando.current = false;
            setCambio(null);
          }}
        />
      )}
    </>
  );
}

interface PropsGenerador {
  oferta: Curso[];
  /** Se están viendo los programas */
  oculto: boolean;
  modo: Modo | null;
  alCambiarModo: (modo: Modo | null) => void;
  consentimiento: ReturnType<typeof useConsentimiento>;
  pasarA: (destino: Destino, hacer: () => void) => void;
}

/** La portada y los dos modos, con el horario del alumno. */
function Generador({ oferta, oculto, modo, alCambiarModo, consentimiento, pasarA }: PropsGenerador) {
  const { estado, cursos, avisos, guardado, acciones } = useHorarios(oferta);
  const { semestre } = estado;
  const yaEntro = useRef(false); // en esta visita
  // Esta oferta no tiene grupos SUA.
  const disponibles = useMemo(() => filtrarPorSemestre(oferta, semestre, 'escolarizado'), [oferta, semestre]);

  function iniciar(nuevo: string, elegido: Modo) {
    // entrar() registra la visita, así que solo va una vez.
    if (!yaEntro.current) acciones.entrar(nuevo);
    else if (nuevo !== semestre) acciones.cambiarSemestre(nuevo);
    yaEntro.current = true;
    analiticas.cambiarModo(elegido);
    alCambiarModo(elegido);
  }

  if (oculto) return null;
  return (
    <>
      {modo ? (
        <>
          <Espacio
            oferta={oferta}
            disponibles={disponibles}
            estado={estado}
            cursos={cursos}
            acciones={acciones}
            avisos={avisos}
            guardado={guardado}
            modoInicial={modo}
            decision={consentimiento.decision}
            alCambiarDecision={consentimiento.volverAPreguntar}
            alSalir={() => pasarA('portada', () => alCambiarModo(null))}
          />
          {VER_ENVIOS && <EnviosSimulados />}
        </>
      ) : (
        <Portada
          inicial={semestre}
          alIniciar={(nuevo, elegido) => pasarA(elegido, () => iniciar(nuevo, elegido))}
        />
      )}
    </>
  );
}

/** Pone la pantalla nueva en ese instante y desde arriba, sin el scroll suave de Bootstrap. */
function cambiarPantalla(hacer: () => void) {
  flushSync(hacer);
  window.scrollTo({ top: 0, behavior: 'instant' });
}
