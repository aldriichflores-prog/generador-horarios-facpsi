import { plural } from '../../logica/nombres.ts';
import { temaDe } from '../../logica/programas/temas.ts';
import { dependenciaEnTarjeta, nombreTipo, oracionNormal } from '../../logica/programas/textos.ts';
import type { Programa } from '../../tiposProgramas.ts';
import Icono from './Iconos.tsx';

interface Props {
  programa: Programa;
  /** Actividad que más se parece a la búsqueda */
  coincidencia?: string;
  conClave: boolean;
  activa: boolean;
  guardado: boolean;
  alAbrir: () => void;
  alGuardar: () => void;
}

export default function Tarjeta({ programa: p, coincidencia, conClave, activa, guardado, alAbrir, alGuardar }: Props) {
  return (
    <article className={activa ? 'pg-tarjeta pg-tarjeta--activa' : 'pg-tarjeta'}>
      <button
        type="button"
        id={`programa-${p.id}`}
        className="pg-tarjeta__abrir"
        aria-current={activa || undefined}
        onClick={alAbrir}
      >
        <span className="pg-tarjeta__tema" style={{ background: temaDe(p.eje).color }}></span>
        <span className="pg-tarjeta__texto">
          <b>{p.nombre}</b>
          <span className="pg-tarjeta__lugar">{dependenciaEnTarjeta(p)}</span>
          {coincidencia && <span className="pg-tarjeta__coincide">{oracionNormal(coincidencia)}</span>}
          <span className="pg-tarjeta__datos">
            <span>{nombreTipo(p.tipo)}</span>
            {p.modalidad.length > 0 && <span>{p.modalidad.join(', ')}</span>}
            {p.turno.length > 0 && <span>{p.turno.join(', ')}</span>}
            <span>{plural(p.disponibles, 'lugar', 'lugares')}</span>
            {conClave && <span>Clave {p.clave}</span>}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="pg-tarjeta__guardar"
        aria-label={`${guardado ? 'Quitar de guardados' : 'Guardar'}: ${p.nombre}`}
        onClick={alGuardar}
      >
        <Icono nombre="guardar" relleno={guardado} />
      </button>
    </article>
  );
}
