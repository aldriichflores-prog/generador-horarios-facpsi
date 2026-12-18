import { useState } from 'react';
import { textoHorario } from '../../../logica/nombres.ts';
import { convertirMinutos, minutosAHora } from '../../../logica/tiempo.ts';
import SelectorHora from './SelectorHora.tsx';
import type { DatosActividad } from '../../../logica/actividades.ts';
import type { Actividad, Id } from '../../../tipos.ts';

const DIAS: [dia: string, corto: string][] = [
  ['LUNES', 'Lun'], ['MARTES', 'Mar'], ['MIERCOLES', 'Mié'], ['JUEVES', 'Jue'], ['VIERNES', 'Vie'], ['SABADO', 'Sáb'],
];

interface Props {
  actividades: Actividad[];
  /** Lanza un Error con el mensaje para el alumno si algo no es válido */
  alAgregar: (datos: DatosActividad) => void;
  alQuitar: (id: Id) => void;
}

/** Inglés, trabajo, deporte... Son las mismas en los dos modos. */
export default function Actividades({ actividades, alAgregar, alQuitar }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [dias, setDias] = useState<string[]>([]);
  const [inicio, setInicio] = useState('16:00');
  const [fin, setFin] = useState('18:00');
  const [eligiendo, setEligiendo] = useState<'inicio' | 'fin' | null>(null); // un solo panel de hora a la vez
  const [error, setError] = useState('');

  function cerrar() {
    setEligiendo(null);
    setAbierto(false);
  }

  /** Si el inicio alcanza o pasa al fin, el fin se mueve una hora después. */
  function cambiarInicio(nuevo: string) {
    setInicio(nuevo);
    const minutos = convertirMinutos(nuevo);
    if (minutos >= convertirMinutos(fin)) setFin(minutosAHora(Math.min(minutos + 60, convertirMinutos('23:45'))));
  }

  function agregar() {
    try {
      // Los días van en orden de semana, sin importar cómo se marcaron.
      alAgregar({ nombre, dias: DIAS.map(([d]) => d).filter((d) => dias.includes(d)), inicio, fin });
      setNombre('');
      setDias([]);
      setError('');
      cerrar();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="actividades">
      {actividades.map((a) => (
        <div key={a.id_unico} className="actividades__una">
          <span>
            <b>{a.asignatura}</b>
            <small>{textoHorario(a)}</small>
          </span>
          <button type="button" className="icono" aria-label={`Quitar ${a.asignatura}`} onClick={() => alQuitar(a.id_unico)}>
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
      ))}
      {abierto ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            agregar();
          }}
        >
          <label>
            Actividad
            <input value={nombre} placeholder="Inglés, trabajo, gimnasio" onChange={(e) => setNombre(e.target.value)} />
          </label>
          <div className="actividades__dias" role="group" aria-label="Días">
            {DIAS.map(([dia, corto]) => (
              <button
                key={dia}
                type="button"
                className="opcion"
                aria-pressed={dias.includes(dia)}
                onClick={() => setDias(dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia])}
              >
                {corto}
              </button>
            ))}
          </div>
          <div className="actividades__horas">
            <SelectorHora
              etiqueta="De"
              nombre="Hora de inicio"
              valor={inicio}
              abierto={eligiendo === 'inicio'}
              alAbrir={(si) => setEligiendo(si ? 'inicio' : null)}
              alCambiar={cambiarInicio}
            />
            <SelectorHora
              etiqueta="A"
              nombre="Hora de fin"
              valor={fin}
              abierto={eligiendo === 'fin'}
              alAbrir={(si) => setEligiendo(si ? 'fin' : null)}
              alCambiar={setFin}
            />
          </div>
          {error && (
            <p className="aviso-rojo" role="alert">
              {error}
            </p>
          )}
          <div className="botones">
            <button type="submit" className="boton boton--principal">
              Agregar
            </button>
            <button type="button" className="boton boton--simple" onClick={cerrar}>
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="boton" onClick={() => setAbierto(true)}>
          <i className="bi bi-plus-lg" aria-hidden="true"></i> Actividad extra
        </button>
      )}
    </div>
  );
}
