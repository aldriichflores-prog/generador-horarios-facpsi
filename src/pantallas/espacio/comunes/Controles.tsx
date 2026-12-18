import { useEffect, useRef, useState, type ReactNode } from 'react';
import { analiticas } from '../../../datos/analiticas.ts';
import { rangoIdeal } from '../../../logica/creditos.ts';
import type { Formato, Modo } from '../../../tipos.ts';

export type Vista = 'semana' | 'lista';

interface PropsVista {
  vista: Vista;
  alCambiar: (vista: Vista) => void;
  modo: Modo;
}

export function SelectorVista({ vista, alCambiar, modo }: PropsVista) {
  const elegir = (nueva: Vista) => {
    const prefijo = modo === 'auto' ? 'auto_' : '';
    analiticas.herramienta(`${prefijo}visual_${nueva === 'semana' ? 'on' : 'off'}`);
    alCambiar(nueva);
  };
  return (
    <div className="vistas" role="group" aria-label="Vista del horario">
      <button type="button" aria-pressed={vista === 'semana'} onClick={() => elegir('semana')}>
        Tabla dinámica
      </button>
      <button type="button" aria-pressed={vista === 'lista'} onClick={() => elegir('lista')}>
        Lista
      </button>
    </div>
  );
}

interface PropsMenu {
  boton: ReactNode;
  /** Para lectores de pantalla, cuando el botón es solo un ícono */
  etiqueta?: string;
  clase?: string;
  ocupado?: boolean;
  opciones: { nombre: string; alElegir: () => void; rojo?: boolean }[];
}

export function Menu({ boton, etiqueta, clase = 'boton', ocupado, opciones }: PropsMenu) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const afuera = (e: Event) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('pointerdown', afuera);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', afuera);
      document.removeEventListener('keydown', escape);
    };
  }, [abierto]);

  return (
    <div className="menu" ref={caja}>
      <button
        type="button"
        className={clase}
        aria-label={etiqueta}
        aria-expanded={abierto}
        disabled={ocupado}
        onClick={() => setAbierto(!abierto)}
      >
        {boton}
      </button>
      {abierto && (
        <div className="menu__opciones">
          {opciones.map(({ nombre, alElegir, rojo }) => (
            <button
              key={nombre}
              type="button"
              className={rojo ? 'aviso-rojo' : undefined}
              onClick={() => {
                setAbierto(false);
                alElegir();
              }}
            >
              {nombre}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export const FORMATOS: [Formato, string][] = [['pdf', 'PDF'], ['png', 'PNG'], ['excel', 'Excel'], ['csv', 'CSV']];

interface PropsDescarga {
  descargando: boolean;
  alDescargar: (formato: Formato) => void;
}

export function MenuDescarga({ descargando, alDescargar }: PropsDescarga) {
  return (
    <Menu
      ocupado={descargando}
      boton={
        <>
          <i className="bi bi-download" aria-hidden="true"></i> {descargando ? 'Preparando…' : 'Descargar'}
        </>
      }
      opciones={FORMATOS.map(([formato, nombre]) => ({ nombre, alElegir: () => alDescargar(formato) }))}
    />
  );
}

const TOPE = 50; // créditos que caben en la barra

export function Creditos({ total, semestre }: { total: number; semestre: string }) {
  const { min, max } = rangoIdeal(semestre);
  const carga = semestre === 'adicional' ? 'carga obligatoria' : 'carga recomendada';
  const situacion = total > max ? 'sobran' : total >= min ? 'ideal' : 'faltan';
  const texto = !total
    ? 'Elige tu primera materia'
    : situacion === 'ideal'
      ? `Vas con la ${carga}`
      : situacion === 'faltan'
        ? `Faltan ${min - total} para la ${carga}`
        : `Pasas el máximo por ${total - max}`;
  return (
    <div className={`creditos creditos--${situacion}`}>
      <span>
        <b>{total}</b> créditos
      </span>
      <span className="creditos__barra" aria-hidden="true">
        <span style={{ left: `${((min - 1) / TOPE) * 100}%`, width: `${((max - min + 1) / TOPE) * 100}%` }}></span>
        <span style={{ width: `${Math.min(100, (total / TOPE) * 100)}%` }}></span>
      </span>
      <span className="creditos__texto solo-ancho">{texto}</span>
      <span className="creditos__texto solo-celular">
        Meta: {min === max ? min : `${min} a ${max}`}
      </span>
    </div>
  );
}
