import { useRef, type KeyboardEvent } from 'react';

const dosCifras = (n: number) => String(n).padStart(2, '0');
const HORAS = Array.from({ length: 18 }, (_, i) => dosCifras(i + 6)); // 06 a 23
const MINUTOS = ['00', '15', '30', '45'];

interface Props {
  /** Texto corto sobre el botón: "De" o "A" */
  etiqueta: string;
  /** Para lectores de pantalla: "Hora de inicio" */
  nombre: string;
  /** "HH:MM" */
  valor: string;
  abierto: boolean;
  alAbrir: (abierto: boolean) => void;
  alCambiar: (valor: string) => void;
}

/** Botón con la hora y, al tocarlo, un panel para elegirla. Va dentro de .actividades__horas. */
export default function SelectorHora({ etiqueta, nombre, valor, abierto, alAbrir, alCambiar }: Props) {
  const boton = useRef<HTMLButtonElement>(null);
  const [hora, minutos] = valor.split(':');

  function cerrar() {
    alAbrir(false);
    boton.current?.focus();
  }
  const alTeclear = (e: KeyboardEvent) => {
    if (abierto && e.key === 'Escape') cerrar();
  };

  return (
    <>
      <div className="hora" onKeyDown={alTeclear}>
        <span aria-hidden="true">{etiqueta}</span>
        <button
          ref={boton}
          type="button"
          className="hora__boton"
          aria-label={`${nombre}, ${valor}`}
          aria-expanded={abierto}
          onClick={() => (abierto ? cerrar() : alAbrir(true))}
        >
          {valor} <i className="bi bi-clock" aria-hidden="true"></i>
        </button>
      </div>
      {abierto && (
        <div className="hora__panel" role="group" aria-label={nombre} onKeyDown={alTeclear}>
          <span id="hora-horas">Hora</span>
          <div className="hora__horas" role="group" aria-labelledby="hora-horas">
            {HORAS.map((h) => (
              <button
                key={h}
                type="button"
                className="opcion"
                aria-pressed={h === hora}
                onClick={() => alCambiar(`${h}:${minutos}`)}
              >
                {h}
              </button>
            ))}
          </div>
          <span id="hora-minutos">Minutos</span>
          <div className="hora__minutos" role="group" aria-labelledby="hora-minutos">
            {MINUTOS.map((m) => (
              <button
                key={m}
                type="button"
                className="opcion"
                aria-pressed={m === minutos}
                onClick={() => {
                  alCambiar(`${hora}:${m}`);
                  cerrar();
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
