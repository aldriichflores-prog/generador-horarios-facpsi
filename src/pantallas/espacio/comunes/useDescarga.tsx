import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { analiticas } from '../../../datos/analiticas.ts';
import { descargarHorario } from '../../../datos/descargas.ts';
import { sumarCreditos } from '../../../logica/creditos.ts';
import { plural } from '../../../logica/nombres.ts';
import Lista from './Lista.tsx';
import Semana from './Semana.tsx';
import type { Colores, Curso, Formato, Modo } from '../../../tipos.ts';

interface Datos {
  /** Materias y actividades extra */
  cursos: Curso[];
  colores: Colores;
  modo: Modo;
  archivo?: string;
}

/**
 * Descarga un horario. PDF y PNG se capturan de una hoja aparte, así salen iguales en celular
 * y en computadora. `hoja` debe colocarse en la pantalla que use el gancho.
 */
export function useDescarga({ cursos, colores, modo, archivo }: Datos): {
  descargar: (formato: Formato) => void;
  descargando: boolean;
  hoja: ReactNode;
} {
  const [formato, setFormato] = useState<Formato | null>(null);
  const elemento = useRef<HTMLDivElement>(null);
  const actual = useRef({ cursos, modo, archivo });
  useEffect(() => {
    actual.current = { cursos, modo, archivo };
  });

  useEffect(() => {
    if (!formato) return;
    const { cursos: lista, modo: origen, archivo: nombre } = actual.current;
    descargarHorario(formato, {
      elemento: elemento.current,
      cursos: lista,
      ...(nombre && { archivo: nombre }),
    }).then((listo) => {
      if (listo) analiticas.exportar(formato, { modo: origen, cursos: lista });
      setFormato(null);
    });
  }, [formato]);

  const materias = cursos.filter((c) => !c.esActividad);
  const hoja =
    formato === 'pdf' || formato === 'png'
      ? createPortal(
          <div className="espacio hoja-descarga" ref={elemento} aria-hidden="true">
            <h1>Mi horario</h1>
            <p>
              {plural(materias.length, 'materia', 'materias')} · {sumarCreditos(materias)} créditos
            </p>
            <div className="hoja-descarga__cuerpo">
              <Semana cursos={cursos} colores={colores} forma="completa" />
              <Lista cursos={cursos} colores={colores} />
            </div>
          </div>,
          document.body,
        )
      : null;

  return { descargar: setFormato, descargando: formato !== null, hoja };
}
