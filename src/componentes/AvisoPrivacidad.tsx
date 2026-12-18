import { useLayoutEffect, useRef, useState } from 'react';
import type { Decision } from '../tipos.ts';

const ALTO = '--alto-aviso'; // en :root; ver base.css

// Si cambia el texto, subir VERSION_AVISO en datos/consentimiento.ts para volver a preguntar.
interface Props {
  alDecidir: (decision: Decision) => void;
}

/** Barra fija abajo, como los avisos de cookies. Se queda hasta que el alumno acepte o rechace. */
export default function AvisoPrivacidad({ alDecidir }: Props) {
  const [abierto, setAbierto] = useState(false);
  const barra = useRef<HTMLElement>(null);

  // Las pantallas le dejan este espacio. Con los detalles abiertos no se mide: se expanden encima.
  useLayoutEffect(() => {
    const elemento = barra.current;
    if (!elemento || abierto) return undefined;
    const medir = () => document.documentElement.style.setProperty(ALTO, `${elemento.offsetHeight}px`);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [abierto]);
  useLayoutEffect(() => () => void document.documentElement.style.removeProperty(ALTO), []);

  return (
    <section className="aviso-privacidad" aria-label="Aviso de privacidad" ref={barra}>
      <div className="aviso-privacidad__texto">
        <p>
          <strong>¿Nos dejas registrar cómo usas el generador?</strong> Se usa para investigación del
          proyecto SADA. No te pedimos nombre ni número de cuenta, y puedes usar la página igual si no
          aceptas.{' '}
          <button
            type="button"
            className="aviso-privacidad__enlace"
            aria-expanded={abierto}
            aria-controls="detalle-privacidad"
            onClick={() => setAbierto(!abierto)}
          >
            {abierto ? 'Ocultar detalles' : 'Ver detalles'}
          </button>
        </p>
        <div id="detalle-privacidad" className="aviso-privacidad__detalles" hidden={!abierto}>
          <p>
            <strong>¿Qué se registra?</strong> Semestre, materias, grupos y profesores que eliges, herramientas
            que usas, tus horarios aunque no los confirmes, los días y horas de tus actividades extra y tu
            calificación de la página.
          </p>
          <p>
            <strong>¿Qué datos de tu dispositivo?</strong> Navegador, tipo de equipo, tamaño de pantalla, idioma,
            zona horaria y desde qué sitio llegaste. Con ellos se calcula un identificador para reconocer visitas
            repetidas.
          </p>
          <p>
            <strong>¿Qué no se registra?</strong> Nombre, número de cuenta ni el nombre de tus actividades extra.
          </p>
          <p>
            <strong>¿Quién?</strong> Proyecto SADA, creadores de esta página. Puedes cambiar tu decisión cuando
            quieras en "¿Cómo funciona?", dentro del generador.
          </p>
        </div>
      </div>
      <div className="aviso-privacidad__botones">
        <button type="button" onClick={() => alDecidir('no')}>
          No, gracias
        </button>
        <button type="button" onClick={() => alDecidir('si')}>
          Aceptar
        </button>
      </div>
    </section>
  );
}
