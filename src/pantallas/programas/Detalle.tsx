import type { RefObject } from 'react';
import { temaDe } from '../../logica/programas/temas.ts';
import {
  apoyosVisibles,
  dependenciaVisible,
  institucionVisible,
  nombreTipo,
  oracionNormal,
  ubicacion,
} from '../../logica/programas/textos.ts';
import type { Programa } from '../../tiposProgramas.ts';
import Icono from './Iconos.tsx';

const DIAS = [
  ['Lunes', 'L'],
  ['Martes', 'M'],
  ['Miércoles', 'M'],
  ['Jueves', 'J'],
  ['Viernes', 'V'],
  ['Fines de semana', 'Fin'],
];

interface Props {
  programa: Programa;
  /** Índice de la actividad que coincide con la búsqueda */
  actividad: number | null;
  /** Vacío si no hay vectores para compararlos */
  parecidos: Programa[];
  guardado: boolean;
  botonRegresar: RefObject<HTMLButtonElement | null>;
  alRegresar: () => void;
  alAbrirParecido: (id: string) => void;
  alGuardar: () => void;
}

export default function Detalle(props: Props) {
  const { programa: p, actividad, parecidos, guardado, botonRegresar, alRegresar, alAbrirParecido, alGuardar } = props;
  const tema = temaDe(p.eje);
  const dependencia = dependenciaVisible(p);
  const institucion = institucionVisible(p);
  const { edades, vulnerable } = p.poblacion;

  return (
    <>
      <button
        type="button"
        className="pg-boton pg-boton--borde pg-detalle__regresar"
        ref={botonRegresar}
        onClick={alRegresar}
      >
        <Icono nombre="regresar" grosor={2.4} />
        Resultados
      </button>

      <div className="pg-detalle__texto">
        <div className="pg-detalle__titulo" style={{ background: tema.color }}>
          <p>
            {nombreTipo(p.tipo)} · {tema.nombre}
          </p>
          <h2>{p.nombre}</h2>
          <p className="pg-detalle__quien">
            {dependencia}
            {institucion !== dependencia && (
              <>
                <br />
                {institucion}
              </>
            )}
          </p>
        </div>

        <dl className="pg-datos">
          <div className="pg-datos__lugares">
            <dt>{p.disponibles === 1 ? 'lugar' : 'lugares'}</dt>
            <dd>{p.disponibles.toLocaleString('es-MX')}</dd>
          </div>
          <Dato nombre="Modalidad" valor={p.modalidad.join(', ') || 'Sin información'} />
          <Dato nombre="Turno" valor={p.turno.join(', ') || 'Sin información'} />
          <div className="pg-datos__dias">
            <dt>Días</dt>
            <dd>
              <span className="visually-hidden">{p.dias.join(', ') || 'Sin información'}</span>
              {DIAS.map(([dia, letra]) => (
                <span key={dia} className={p.dias.includes(dia) ? 'pg-dia pg-dia--si' : 'pg-dia'} aria-hidden="true">
                  {letra}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        <h3>Qué harías</h3>
        <ul className="pg-actividades">
          {p.actividades.map((texto, i) => (
            <li key={i} className={i === actividad ? 'pg-coincide' : undefined}>
              {oracionNormal(texto)}
            </li>
          ))}
        </ul>

        <h3>Objetivo</h3>
        <p>{oracionNormal(p.objetivo)}</p>

        <dl className="pg-mas">
          <Dato nombre="Dónde" valor={ubicacion(p) || 'Sin información'} />
          {edades.length > 0 && <Dato nombre="Población" valor={edades.join(', ')} />}
          {vulnerable !== null && <Dato nombre="Atiende a población vulnerada" valor={vulnerable ? 'Sí' : 'No'} />}
          <div>
            <dt>Apoyos</dt>
            {apoyosVisibles(p).map((apoyo, i) => (
              <dd key={i}>{apoyo}</dd>
            ))}
          </div>
        </dl>

        {p.competencias.length > 0 && (
          <>
            <h3>Competencias que desarrollas</h3>
            <ul className="pg-competencias">
              {p.competencias.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </>
        )}

        {parecidos.length > 0 && (
          <>
            <h3>Programas parecidos</h3>
            <div className="pg-parecidos">
              {parecidos.map((otro) => (
                <button key={otro.id} type="button" onClick={() => alAbrirParecido(otro.id)}>
                  <i style={{ background: temaDe(otro.eje).color }}></i>
                  <span>
                    <b>{otro.nombre}</b>
                    <small>{dependenciaVisible(otro)}</small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="pg-detalle__pie">
        <a className="pg-boton pg-boton--oro" href={p.url} target="_blank" rel="noopener">
          Contacto en SIASSyPP
          <Icono nombre="salir" />
        </a>
        <button type="button" className="pg-boton pg-boton--borde" aria-pressed={guardado} onClick={alGuardar}>
          <Icono nombre="guardar" relleno={guardado} />
          {guardado ? 'Guardado' : 'Guardar'}
        </button>
      </div>
    </>
  );
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  );
}
