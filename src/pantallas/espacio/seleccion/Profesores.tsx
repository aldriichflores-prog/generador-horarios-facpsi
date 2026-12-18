import { useState, type ReactNode } from 'react';
import { lineasHorario, nombreMateria, partesNota, plural, visibleDe } from '../../../logica/nombres.ts';
import type { Situacion } from '../../../logica/grupos.ts';
import type { Curso, Id, Modo } from '../../../tipos.ts';

interface Nota {
  titulo?: string;
  /** Grupos que comparten horario; cada conjunto va en su etiqueta */
  conjuntos?: string[];
  texto?: string;
}

// 2.º y 4.º se inscriben por grupos completos.
const MISMO_HORARIO = 'Mismo horario, distinto profesor';
const NOTAS: Record<string, Nota> = {
  '2': {
    titulo: MISMO_HORARIO,
    conjuntos: ['2001 y 2002', '2003 y 2004', '2005 y 2006', '2007 y 2008', '2010 y 2011'],
  },
  '4': {
    titulo: MISMO_HORARIO,
    conjuntos: ['4001 y 4002', '4003 y 4004', '4005 y 4006', '4007 a 4009', '4011 y 4012'],
    texto: 'En ACA III, elige la práctica que indica tu grupo de teoría.',
  },
  adicional: {
    texto: 'Elige materias de 6.º y 8.º que no hayas inscrito antes. Carga obligatoria: de 31 a 41 créditos.',
  },
};

const nombreDe = (c: Curso) => (c.esActividad ? c.asignatura : nombreMateria(c.asignatura));

interface Props {
  modo: Modo;
  semestre: string;
  materia: string;
  grupos: Curso[];
  situacionDe: (curso: Curso) => Situacion;
  /** En el modo manual, elige o quita el grupo; en el automático, lo marca o desmarca */
  alElegir: (curso: Curso) => void;
  /** Elige un grupo que choca y quita lo que estorba */
  alCambiar?: (curso: Curso, conflictos: Curso[]) => void;
  alPrevisualizar?: (curso: Curso | null) => void;
  /** En celular, esta lista es una hoja que se cierra */
  alCerrar: () => void;
}

/** Paso 2: grupos de la materia. Usar con key={materia}. */
export default function Profesores({
  modo, semestre, materia, grupos, situacionDe, alElegir, alCambiar, alPrevisualizar, alCerrar,
}: Props) {
  const [soloLibres, setSoloLibres] = useState(false);
  const [abierto, setAbierto] = useState<Id | null>(null); // grupo con traslape que el alumno tocó
  const manual = modo === 'manual';

  const lista = grupos.map((curso) => ({ curso, ...situacionDe(curso) }));
  const libres = lista.filter((g) => g.estado === 'default' || g.estado === 'inscrita');
  const marcados = lista.filter((g) => g.estado === 'inscrita').length;

  const previsualizar = (curso: Curso | null) =>
    alPrevisualizar?.(curso ?? grupos.find((g) => g.id_unico === abierto) ?? null);

  return (
    <section className="panel panel--profesores" aria-label="Profesores">
      <div className="panel__cabeza">
        <div>
          <h2 className="panel__titulo">
            <span className="solo-ancho">2. Profesor</span>
            <span className="solo-celular">{materia && nombreMateria(materia)}</span>
          </h2>
          <p className="panel__detalle">
            <span className="solo-ancho">{materia && nombreMateria(materia)}</span>
            <span className="solo-celular">{manual ? 'Elige a tu profesor' : 'Marca a todos los que te gusten'}</span>
          </p>
        </div>
        <button type="button" className="icono solo-celular" aria-label="Cerrar" onClick={alCerrar}>
          <i className="bi bi-x-lg"></i>
        </button>
      </div>
      {manual ? (
        <label className="casilla">
          <input type="checkbox" checked={soloLibres} onChange={(e) => setSoloLibres(e.target.checked)} />
          Solo los que no se traslapan ({libres.length} de {grupos.length})
        </label>
      ) : (
        <p className="panel__indicacion solo-ancho">Marca a todos los que te gusten</p>
      )}
      <div className="profesores">
        {NOTAS[semestre] && <NotaSemestre {...NOTAS[semestre]} />}
        {(soloLibres && manual ? libres : lista).map(({ curso, estado, conflictos }) => {
          const { profesor, nota } = visibleDe(curso);
          const elegido = estado === 'inscrita';
          const choca = estado === 'traslape';
          const enCambio = manual && choca && abierto === curso.id_unico;
          const horario = lineasHorario(curso);
          const con = conflictos.map(nombreDe).join(' y ');
          return (
            <div key={curso.id_unico}>
              <button
                type="button"
                className={`grupo${choca || estado === 'bloqueada' ? ' grupo--ocupado' : ''}`}
                aria-pressed={elegido}
                disabled={manual && estado === 'bloqueada'}
                onMouseEnter={() => previsualizar(elegido ? null : curso)}
                onMouseLeave={() => previsualizar(null)}
                onFocus={() => previsualizar(elegido ? null : curso)}
                onBlur={() => previsualizar(null)}
                onClick={() => {
                  if (manual && choca) {
                    setAbierto(enCambio ? null : curso.id_unico);
                    alPrevisualizar?.(enCambio ? null : curso);
                  } else {
                    setAbierto(null);
                    alPrevisualizar?.(null);
                    alElegir(curso);
                  }
                }}
              >
                {!manual && (
                  <span className="grupo__caja" aria-hidden="true">
                    {elegido && <span className="bi bi-check-lg"></span>}
                  </span>
                )}
                <span className="grupo__texto">
                  <span className="grupo__nombre">{profesor}</span>
                  <span className="grupo__horario">
                    <span className="bi bi-clock" aria-hidden="true"></span>
                    <span>
                      {horario.map(({ dias, hora }) => (
                        <span key={hora} className="grupo__sesion">
                          {dias} <span className="grupo__hora">{hora}</span>
                        </span>
                      ))}
                      {!horario.length && 'Sin horario'}
                    </span>
                  </span>
                  {choca && !enCambio && <Traslape>Se traslapa con {con}</Traslape>}
                  {estado === 'bloqueada' && (
                    <Traslape>No corresponde al otro grupo de ACA III que elegiste</Traslape>
                  )}
                  {nota && (
                    <span className="grupo__nota">
                      {partesNota(nota).map(({ etiqueta, texto }, i) => (
                        <span key={i}>
                          <span className="grupo__etiqueta">{etiqueta}:</span> {texto}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span className="grupo__numero">
                  {elegido && manual && <span className="bi bi-check-lg" aria-hidden="true"></span>} {curso.grupo}
                </span>
              </button>
              {enCambio && (
                <div className="cambio">
                  <p>Si lo eliges, se quita {con}.</p>
                  <div className="botones">
                    <button
                      type="button"
                      className="boton boton--rojo"
                      onClick={() => {
                        setAbierto(null);
                        alPrevisualizar?.(null);
                        alCambiar?.(curso, conflictos);
                      }}
                    >
                      Cambiar
                    </button>
                    <button
                      type="button"
                      className="boton boton--simple"
                      onClick={() => {
                        setAbierto(null);
                        alPrevisualizar?.(null);
                      }}
                    >
                      Dejarlo igual
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {manual && soloLibres && !libres.length && (
          <p className="vacio">Todos los grupos se traslapan con tu horario.</p>
        )}
      </div>
      {!manual && (
        <button type="button" className="boton boton--principal solo-celular" onClick={alCerrar}>
          {marcados ? `Listo, ${plural(marcados, 'marcado', 'marcados')}` : 'Listo'}
        </button>
      )}
    </section>
  );
}

/** Aviso en rojo dentro de la tarjeta, que es un botón: solo lleva span. */
function Traslape({ children }: { children: ReactNode }) {
  return (
    <span className="grupo__aviso aviso-rojo">
      <span className="bi bi-exclamation-triangle" aria-hidden="true"></span>
      <span>{children}</span>
    </span>
  );
}

function NotaSemestre({ titulo, conjuntos, texto }: Nota) {
  if (!conjuntos) return <p className="nota">{texto}</p>;
  return (
    <div className="nota-grupos">
      <p className="nota-grupos__titulo">
        <i className="bi bi-people-fill" aria-hidden="true"></i> {titulo}
      </p>
      <ul>
        {conjuntos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      {texto && <p>{texto}</p>}
    </div>
  );
}
