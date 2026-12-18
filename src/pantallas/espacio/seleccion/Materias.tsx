import { useState, type ReactNode } from 'react';
import { materiasPorArea } from '../../../logica/oferta.ts';
import { nombreArea, nombreMateria, plural, sinAcentos } from '../../../logica/nombres.ts';
import type { Curso } from '../../../tipos.ts';

export interface Elegida {
  texto: string;
  color: string;
  borde: string;
}

interface Props {
  /** Los del semestre elegido */
  disponibles: Curso[];
  activa: string;
  /** Qué eligió el alumno en esa materia, o null */
  elegidaDe: (asignatura: string) => Elegida | null;
  /** Materia que hace falta para completar otra (ACA III) */
  requerida?: string | null;
  alAbrir: (asignatura: string) => void;
  /** Actividades extra */
  children: ReactNode;
}

/** Paso 1: lista de materias del semestre. Usar con key={semestre}. */
export default function Materias({ disponibles, activa, elegidaDe, requerida, alAbrir, children }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const buscada = sinAcentos(busqueda.trim());
  const areas = materiasPorArea(disponibles)
    .map(({ area, materias }) => ({
      area,
      materias: materias.filter((m) => sinAcentos(`${nombreMateria(m)} ${m}`).includes(buscada)),
    }))
    .filter(({ materias }) => materias.length);

  return (
    <section className="panel panel--materias" aria-label="Materias">
      <h2 className="panel__titulo">
        <span className="solo-ancho">1. </span>Materia
      </h2>
      <label className="buscar">
        <i className="bi bi-search" aria-hidden="true"></i>
        <input
          type="search"
          placeholder="Buscar materia"
          aria-label="Buscar materia"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </label>
      <div className="materias">
        {areas.map(({ area, materias }) => (
          <div key={area}>
            {nombreArea(area) && <h3 className="materias__area">{nombreArea(area)}</h3>}
            {materias.map((m) => {
              const grupos = disponibles.filter((c) => c.asignatura === m);
              const elegida = elegidaDe(m);
              return (
                <button
                  key={m}
                  type="button"
                  className="fila"
                  aria-pressed={m === activa}
                  onClick={() => alAbrir(m)}
                >
                  <span
                    className="punto"
                    style={elegida ? { background: elegida.color, borderColor: elegida.borde } : undefined}
                  ></span>
                  <span className="fila__texto">
                    <b>{nombreMateria(m)}</b>
                    {m === requerida ? (
                      <small className="aviso-rojo">Te falta esta para completar ACA III</small>
                    ) : (
                      <small>
                        {elegida?.texto ??
                          `${plural(grupos.length, 'grupo', 'grupos')} · ${grupos[0].creditos} créditos`}
                      </small>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        {!areas.length && (
          <p className="vacio">
            {disponibles.length ? 'Ninguna materia coincide con tu búsqueda.' : 'No hay grupos de este sistema en la oferta.'}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
