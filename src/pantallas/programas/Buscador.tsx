import { useRef, useState, type FormEvent } from 'react';
import Icono from './Iconos.tsx';

const SUGERENCIAS = [
  'Trabajar con adultos mayores',
  'Análisis de datos',
  'Terapia con niñas y niños',
  'Recursos humanos',
  'Neurociencias y cerebro',
  'Violencia de género',
  'Investigación en laboratorio',
  'Apoyo emocional a estudiantes',
];

/** Adorno de la derecha: [lugar en la cuadrícula, color] */
const BLOQUES = [
  ['2 / 1 / 5 / 2', '#3FCFA0'],
  ['1 / 2 / 3 / 3', '#F2BE3A'],
  ['3 / 2 / 6 / 3', '#6FB1FF'],
  ['2 / 3 / 4 / 4', '#FF8A6B'],
  ['4 / 3 / 6 / 4', '#FF9CCB'],
  ['1 / 4 / 4 / 5', '#B98CFF'],
  ['3 / 5 / 6 / 6', '#C6E05A'],
];

interface Props {
  inert: boolean;
  /** Búsqueda que se está mostrando, o vacío */
  buscado: string;
  alBuscar: (texto: string) => void;
}

export default function Buscador({ inert, buscado, alBuscar }: Props) {
  const [texto, setTexto] = useState('');
  const campo = useRef<HTMLInputElement>(null);

  function buscar(nuevo: string) {
    setTexto(nuevo);
    alBuscar(nuevo);
  }
  function enviar(e: FormEvent) {
    e.preventDefault();
    buscar(texto);
    // En celular, baja el teclado para dejar ver los resultados.
    if (window.matchMedia('(pointer: coarse)').matches) campo.current?.blur();
  }

  return (
    <section className="pg-banda" aria-label="Buscador" inert={inert}>
      <div className="pg-banda__centro">
        <h1>Encuentra dónde hacer tu servicio social o prácticas</h1>
        <form className="pg-busca" role="search" onSubmit={enviar}>
          <label htmlFor="busca-programas" className="visually-hidden">
            ¿Qué te gustaría hacer?
          </label>
          <Icono nombre="buscar" lado={22} grosor={2.2} />
          <input
            id="busca-programas"
            ref={campo}
            type="search"
            autoComplete="off"
            maxLength={200} // el límite de sada-buscador
            placeholder="¿Qué te gustaría hacer?"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          {texto && (
            <button
              type="button"
              className="pg-icono"
              aria-label="Borrar búsqueda"
              onClick={() => {
                buscar('');
                campo.current?.focus();
              }}
            >
              <Icono nombre="cerrar" grosor={2.4} />
            </button>
          )}
          <button type="submit" className="pg-boton pg-boton--oro">
            Buscar
          </button>
        </form>
        <div className="pg-sugerencias" role="group" aria-label="Ideas para buscar">
          {SUGERENCIAS.map((s) => (
            <button key={s} type="button" aria-pressed={buscado === s} onClick={() => buscar(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="pg-adorno" aria-hidden="true">
        {BLOQUES.map(([lugar, color]) => (
          <i key={lugar} style={{ gridArea: lugar, background: color }}></i>
        ))}
      </div>
    </section>
  );
}
