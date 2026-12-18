import { useEffect, useRef } from 'react';
import { Modal } from 'bootstrap';
import type { Decision, Modo } from '../../../tipos.ts';

const PASOS: Record<Modo, string[]> = {
  manual: [
    'Abre una materia. Verás a sus profesores y horarios.',
    'Elige un grupo. Si se traslapa con otro, te decimos con cuál y puedes cambiarlo.',
    'Cuando tu horario esté completo, presiona "Mi opción principal".',
  ],
  auto: [
    'Abre una materia y marca a todos los profesores que te gusten.',
    'Repite con las demás materias. Si tienes inglés, trabajo u otra actividad, agrégala.',
    'Presiona "Generar horarios" y filtra por días, turno o profesor.',
  ],
};

interface Props {
  modo: Modo;
  decision: Decision | null;
  alCambiarDecision: () => void;
  alCerrar: () => void;
}

export default function Ayuda({ modo, decision, alCambiarDecision, alCerrar }: Props) {
  const ventana = useRef<HTMLDialogElement>(null);
  useEffect(() => ventana.current?.showModal(), []);

  const pasos = [...PASOS[modo]];
  // Sin aceptar no se registra nada, así que solo se dice a quien aceptó.
  if (modo === 'manual' && decision === 'si') {
    pasos.push(`${pasos.pop()} Con eso también ayudas a la recopilación de datos.`);
  }

  return (
    <dialog
      ref={ventana}
      className="ayuda"
      aria-labelledby="titulo-ayuda"
      onClose={alCerrar}
      onClick={(e) => e.target === ventana.current && alCerrar()}
    >
      <div className="ayuda__caja">
        <h2 id="titulo-ayuda">{modo === 'manual' ? 'Modo manual' : 'Modo automático'}</h2>
        <ol>
          {pasos.map((paso) => (
            <li key={paso}>{paso}</li>
          ))}
        </ol>
        <button type="button" className="boton boton--principal" onClick={alCerrar}>
          Entendido
        </button>
        <p className="ayuda__extra">
          <button
            type="button"
            className="enlace"
            onClick={() => {
              alCerrar();
              Modal.getOrCreateInstance('#modalReglas').show();
            }}
          >
            Normativa y créditos
          </button>
          {decision && (
            <button
              type="button"
              className="enlace"
              onClick={() => {
                alCerrar();
                alCambiarDecision();
              }}
            >
              {decision === 'si' ? 'Aceptaste' : 'No aceptaste'} el registro de uso. Cambiar
            </button>
          )}
        </p>
      </div>
    </dialog>
  );
}
