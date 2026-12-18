import { useMemo, type RefObject } from 'react';
import { contarOpcion, SIN_FILTROS } from '../../logica/programas/filtros.ts';
import { temasPresentes } from '../../logica/programas/temas.ts';
import { plural } from '../../logica/nombres.ts';
import type { FiltrosProgramas, Programa } from '../../tiposProgramas.ts';
import Icono from './Iconos.tsx';
import { alternar, filtrosActivos, LUGARES } from './opciones.ts';

interface OpcionLista {
  valor: string;
  nombre: string;
  color?: string;
}

const enOpciones = (valores: string[]): OpcionLista[] => valores.map((valor) => ({ valor, nombre: valor }));
const MODALIDADES = enOpciones(['Presencial', 'Híbrido', 'A distancia', 'Por proyecto']);
const TURNOS = enOpciones(['Matutino', 'Vespertino', 'Mixto']);

interface Props {
  /** En celular, a pantalla completa */
  abierto: boolean;
  inert: boolean;
  /** Los de la búsqueda o los guardados, antes de filtrar */
  programas: Programa[];
  filtros: FiltrosProgramas;
  total: number;
  alFiltrar: (cambios: Partial<FiltrosProgramas>) => void;
  alCerrar: () => void;
  botonCerrar: RefObject<HTMLButtonElement | null>;
}

export default function Filtros({ abierto, inert, programas, filtros, total, alFiltrar, alCerrar, botonCerrar }: Props) {
  const temas: OpcionLista[] = useMemo(() => temasPresentes(programas.map((p) => p.eje)), [programas]);

  const casillas = (grupo: 'modalidad' | 'turno' | 'tema', opciones: OpcionLista[]) =>
    opciones.map(({ valor, nombre, color }) => (
      <Opcion
        key={valor}
        nombre={nombre}
        color={color}
        cuantos={contarOpcion(programas, filtros, grupo, [valor])}
        marcada={filtros[grupo].includes(valor)}
        alCambiar={() => alFiltrar({ [grupo]: alternar(filtros[grupo], valor) })}
      />
    ));

  return (
    <aside className={abierto ? 'pg-filtros pg-filtros--abierto' : 'pg-filtros'} aria-label="Filtros" inert={inert}>
      <div className="pg-filtros__titulo">
        <h2>Filtros</h2>
        {filtrosActivos(filtros).length > 0 && (
          <button type="button" className="pg-enlace" onClick={() => alFiltrar(SIN_FILTROS)}>
            Quitar todos
          </button>
        )}
        <button
          type="button"
          className="pg-icono pg-celular"
          aria-label="Cerrar filtros"
          ref={botonCerrar}
          onClick={alCerrar}
        >
          <Icono nombre="cerrar" lado={20} grosor={2.4} />
        </button>
      </div>
      <div className="pg-filtros__grupos">
        <fieldset>
          <legend>Lugar</legend>
          {LUGARES.map(([valor, nombre]) => (
            <Opcion
              key={valor}
              tipo="radio"
              nombre={nombre}
              cuantos={contarOpcion(programas, filtros, 'lugar', valor)}
              marcada={filtros.lugar === valor}
              alCambiar={() => alFiltrar({ lugar: valor })}
            />
          ))}
        </fieldset>
        <fieldset>
          <legend>Modalidad</legend>
          {casillas('modalidad', MODALIDADES)}
        </fieldset>
        <fieldset>
          <legend>Turno</legend>
          {casillas('turno', TURNOS)}
          <Opcion
            nombre="Fines de semana"
            cuantos={contarOpcion(programas, filtros, 'finDeSemana', true)}
            marcada={filtros.finDeSemana}
            alCambiar={() => alFiltrar({ finDeSemana: !filtros.finDeSemana })}
          />
        </fieldset>
        <fieldset>
          <legend>Apoyos</legend>
          <Opcion
            nombre="Con apoyo económico"
            cuantos={contarOpcion(programas, filtros, 'apoyoEconomico', true)}
            marcada={filtros.apoyoEconomico}
            alCambiar={() => alFiltrar({ apoyoEconomico: !filtros.apoyoEconomico })}
          />
        </fieldset>
        <fieldset>
          <legend>Tema</legend>
          {casillas('tema', temas)}
        </fieldset>
      </div>
      <div className="pg-filtros__pie pg-celular">
        <button type="button" className="pg-boton pg-boton--oro" onClick={alCerrar}>
          Ver {plural(total, 'programa', 'programas')}
        </button>
      </div>
    </aside>
  );
}

interface PropsOpcion {
  tipo?: 'checkbox' | 'radio';
  nombre: string;
  color?: string;
  cuantos: number;
  marcada: boolean;
  alCambiar: () => void;
}

function Opcion({ tipo = 'checkbox', nombre, color, cuantos, marcada, alCambiar }: PropsOpcion) {
  return (
    <label className="pg-opcion">
      <input
        type={tipo}
        name={tipo === 'radio' ? 'lugar-programas' : undefined}
        checked={marcada}
        onChange={alCambiar}
      />
      {color && <i style={{ background: color }}></i>}
      <span>{nombre}</span>
      <small>{cuantos.toLocaleString('es-MX')}</small>
    </label>
  );
}
