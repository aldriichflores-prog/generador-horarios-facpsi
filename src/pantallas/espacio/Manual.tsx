import { useState } from 'react';
import { esActividad } from '../../logica/actividades.ts';
import { sumarCreditos } from '../../logica/creditos.ts';
import Lista from './comunes/Lista.tsx';
import Semana from './comunes/Semana.tsx';
import { Creditos, Menu, MenuDescarga, SelectorVista, type Vista } from './comunes/Controles.tsx';
import { useDescarga } from './comunes/useDescarga.tsx';
import type { Acciones } from '../../ganchos/useHorarios.ts';
import type { Curso, EstadoAlumno } from '../../tipos.ts';

interface Props {
  estado: EstadoAlumno;
  /** Los del horario activo */
  cursos: Curso[];
  acciones: Acciones;
  previa: Curso | null;
  alAbrir: (curso: Curso) => void;
  alConfirmar: () => void;
  avisar: (texto: string) => void;
}

/** El horario del modo manual, con sus herramientas. */
export default function Manual({ estado, cursos, acciones, previa, alAbrir, alConfirmar, avisar }: Props) {
  const [vista, setVista] = useState<Vista>('semana');
  const { colores, semestre, historial, futuro } = estado;
  const todo = [...cursos, ...estado.actividades];
  const { descargar, descargando, hoja } = useDescarga({ cursos: todo, colores, modo: 'manual' });

  return (
    <section className="panel panel--horario" aria-label="Mi horario">
      <div className="herramientas">
        <h2 className="panel__titulo solo-ancho">Mi horario</h2>
        <SelectorVista vista={vista} alCambiar={setVista} modo="manual" />
        <span className="espaciador"></span>
        <div className="herramientas__par">
          <button type="button" className="boton boton--icono" aria-label="Deshacer" title="Deshacer" disabled={!historial.length} onClick={acciones.deshacer}>
            <i className="bi bi-arrow-counterclockwise"></i>
          </button>
          <button type="button" className="boton boton--icono" aria-label="Rehacer" title="Rehacer" disabled={!futuro.length} onClick={acciones.rehacer}>
            <i className="bi bi-arrow-clockwise"></i>
          </button>
        </div>
        <MenuDescarga descargando={descargando} alDescargar={descargar} />
        <Menu
          clase="boton boton--icono"
          etiqueta="Más opciones"
          boton={<i className="bi bi-three-dots"></i>}
          opciones={[
            {
              nombre: 'Vaciar mi horario',
              rojo: true,
              alElegir: () => {
                acciones.limpiarHorario();
                avisar('Horario vacío. Puedes deshacerlo.');
              },
            },
          ]}
        />
        <button type="button" className="boton boton--principal herramientas__final" disabled={!cursos.length} onClick={alConfirmar}>
          Mi opción principal
        </button>
      </div>
      <div className="solo-ancho">
        <Creditos total={sumarCreditos(cursos)} semestre={semestre} />
      </div>
      {vista === 'semana' ? (
        <div className="marco-semana">
          <Semana cursos={todo} colores={colores} previa={previa} alAbrir={alAbrir} />
          {!todo.length && !previa && (
            <p className="vacio">Aquí verás tu semana. Elige una materia y luego a su profesor.</p>
          )}
        </div>
      ) : (
        <Lista
          cursos={todo}
          colores={colores}
          alQuitar={(c) => (esActividad(c) ? acciones.quitarActividad(c.id_unico) : acciones.alternarCurso(c))}
        />
      )}
      {hoja}
    </section>
  );
}
