import { useState, type ReactNode } from 'react';
import { SEMESTRES } from '../../datos/semestres.ts';
import Dibujo from './Dibujo.tsx';
import EntradaProgramas from './EntradaProgramas.tsx';
import type { Modo } from '../../tipos.ts';

const MODOS: { modo: Modo; titulo: string; detalle: string; icono: ReactNode }[] = [
  {
    modo: 'manual',
    titulo: 'Modo manual',
    detalle: 'Paso a paso, grupo por grupo.',
    icono: (
      <>
        <path d="M4 20h4L19 9l-4-4L4 16z" />
        <path d="m13 7 4 4" />
      </>
    ),
  },
  {
    modo: 'auto',
    titulo: 'Modo automático',
    detalle: 'Todos los horarios posibles.',
    icono: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="1.5" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" />
        <path d="M13 16.5h7M16.5 13v7" />
      </>
    ),
  },
];

const TRAZO = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

interface Props {
  /** Semestre guardado, o vacío */
  inicial: string;
  alIniciar: (semestre: string, modo: Modo) => void;
}

/** Portada: se elige el semestre y el modo, y de aquí se pasa a la pantalla de trabajo. */
export default function Portada({ inicial, alIniciar }: Props) {
  const [semestre, setSemestre] = useState(inicial);
  const bloqueado = !semestre; // los modos se encienden al elegir semestre

  return (
    <div className="psi">
      <main className="cuerpo">
        <div className="izq">
          <div>
            <div className="proyecto">
              <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
                <path
                  d="M2 4h6v11a5 5 0 0 0 5 5h1V2h6v18h1a5 5 0 0 0 5-5V4h6v12a10 10 0 0 1-10 10h-2v6h-6v-6h-2A10 10 0 0 1 2 16z"
                  fill="#F2BE3A"
                />
              </svg>
              Proyecto SADA
            </div>
            <h1>Generador de Horarios</h1>
            <p className="sub">de Apoyo a la Inscripción de la Facultad de Psicología UNAM</p>
          </div>

          <section>
            <h2>¿Qué semestre cursarás?</h2>
            <div className="sems">
              {SEMESTRES.map(([valor, nombre]) => {
                const adicional = valor === 'adicional';
                return (
                  <button
                    key={valor}
                    type="button"
                    className={adicional ? 'sem ad' : 'sem'}
                    aria-label={adicional ? undefined : nombre}
                    aria-pressed={semestre === valor}
                    onClick={() => setSemestre(valor)}
                  >
                    {adicional ? 'Semestre adicional u optativas' : valor}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className={bloqueado ? 'atenuado' : undefined}>¿Cómo quieres armar tu horario?</h2>
            <div className="modos">
              {MODOS.map(({ modo, titulo, detalle, icono }) => (
                <button
                  key={modo}
                  type="button"
                  className={`modo modo--${modo}`}
                  disabled={bloqueado}
                  aria-describedby={bloqueado ? 'falta-semestre' : undefined}
                  onClick={() => alIniciar(semestre, modo)}
                >
                  <span>
                    <svg {...TRAZO} width="28" height="28" strokeWidth="2">
                      {icono}
                    </svg>
                    {/* Una encima de la otra: solo se ve la que toca */}
                    <span className="modo__senal">
                      <svg {...TRAZO} className="modo__candado" width="24" height="24" strokeWidth="2.2">
                        <rect x="5" y="11" width="14" height="9" rx="2" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                      </svg>
                      <svg {...TRAZO} className="modo__flecha" width="24" height="24" strokeWidth="2.4">
                        <path d="M5 12h14m-6-6 6 6-6 6" />
                      </svg>
                    </span>
                  </span>
                  <span>
                    <b>{titulo}</b>
                    <small>{detalle}</small>
                  </span>
                </button>
              ))}
            </div>
            {bloqueado && (
              <p id="falta-semestre" className="visually-hidden">
                Primero elige tu semestre
              </p>
            )}
          </section>

          <EntradaProgramas />

          <p className="afil">
            <strong>No afiliado</strong> a la administración de la Facultad. La inscripción se realiza en los
            enlaces que proporciona la Facultad.
          </p>
        </div>

        <Dibujo semestre={semestre} />
      </main>
    </div>
  );
}
