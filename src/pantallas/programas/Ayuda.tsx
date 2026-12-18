import { useEffect, useRef } from 'react';
import type { MetaProgramas } from '../../tiposProgramas.ts';
import NotaFuente from './NotaFuente.tsx';

interface Props {
  meta: MetaProgramas;
  alCerrar: () => void;
}

/** Con showModal, el navegador retiene el foco, cierra con Escape y regresa el foco al cerrar. */
export default function Ayuda({ meta, alCerrar }: Props) {
  const ventana = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ventana.current?.open) ventana.current?.showModal();
  }, []);
  const cerrar = () => ventana.current?.close();

  return (
    <dialog
      ref={ventana}
      className="pg-ayuda"
      aria-labelledby="titulo-ayuda-programas"
      onClose={alCerrar}
      onClick={(e) => e.target === ventana.current && cerrar()}
    >
      <div className="pg-ayuda__caja">
        <h2 id="titulo-ayuda-programas">¿Cómo funciona?</h2>
        <ol>
          <li>Escribe con tus palabras lo que te gustaría hacer. No necesitas el nombre exacto del programa.</li>
          <li>
            Cada resultado muestra la actividad que más se parece a lo que buscas. Usa los filtros para ajustar lugar,
            modalidad y turno.
          </li>
          <li>Guarda los que te interesen para compararlos. El contacto y el registro están en SIASSyPP.</li>
        </ol>
        <p className="pg-fuente">
          Lo que escribes en el buscador se procesa en Cloudflare para encontrar programas parecidos. SADA no lo
          guarda.
        </p>
        <NotaFuente meta={meta} />
        <button type="button" className="pg-boton pg-boton--oro" onClick={cerrar}>
          Entendido
        </button>
      </div>
    </dialog>
  );
}
