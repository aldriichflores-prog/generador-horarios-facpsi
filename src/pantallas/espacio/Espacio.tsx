import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { analiticas } from '../../datos/analiticas.ts';
import { useGenerador } from '../../ganchos/useGenerador.ts';
import { obtenerChoques } from '../../logica/choques.ts';
import { bordeDe, coloresDeOpcion, completarColores, PALETA } from '../../logica/colores.ts';
import { sumarCreditos } from '../../logica/creditos.ts';
import { faltanteACA, gruposDe, situacionDeGrupo } from '../../logica/grupos.ts';
import { nombreProfesor, plural } from '../../logica/nombres.ts';
import { materiasPorArea } from '../../logica/oferta.ts';
import Normativa from '../../componentes/Normativa.tsx';
import Actividades from './seleccion/Actividades.tsx';
import AvisosGuardado from './comunes/AvisosGuardado.tsx';
import Ayuda from './comunes/Ayuda.tsx';
import Barra from './comunes/Barra.tsx';
import { Creditos } from './comunes/Controles.tsx';
import Listo, { type HorarioFinal } from './Listo.tsx';
import Manual from './Manual.tsx';
import Materias, { type Elegida } from './seleccion/Materias.tsx';
import Opciones from './automatico/Opciones.tsx';
import Profesores from './seleccion/Profesores.tsx';
import Selecciones from './automatico/Selecciones.tsx';
import SinHorarios from './automatico/SinHorarios.tsx';
import type { Horarios } from '../../ganchos/useHorarios.ts';
import type { Bolsa, Curso, Decision, Modo } from '../../tipos.ts';

interface Props extends Pick<Horarios, 'estado' | 'cursos' | 'acciones' | 'avisos' | 'guardado'> {
  oferta: Curso[];
  /** Cursos del semestre elegido */
  disponibles: Curso[];
  modoInicial: Modo;
  decision: Decision | null;
  alCambiarDecision: () => void;
  /** Vuelve a la portada */
  alSalir: () => void;
}

type Pantalla = 'elegir' | 'opciones' | 'listo';

/** Pantalla de trabajo: modo manual, modo automático, opciones y horario final. */
export default function Espacio({
  oferta, disponibles, estado, cursos, acciones, avisos, guardado, modoInicial, decision, alCambiarDecision, alSalir,
}: Props) {
  const { semestre, bolsa, actividades } = estado;
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [pantalla, setPantalla] = useState<Pantalla>('elegir');
  const [abierta, setAbierta] = useState(''); // materia
  const [previa, setPrevia] = useState<Curso | null>(null);
  const [final, setFinal] = useState<HorarioFinal | null>(null);
  const [ayuda, setAyuda] = useState(false);
  // Solo en celular
  const [hoja, setHoja] = useState(false); // profesores
  const [pestana, setPestana] = useState<'materias' | 'horario'>('materias');
  const [aviso, avisar] = useAviso();
  const generador = useGenerador(estado);
  const { corrida, progreso } = generador;

  const primera = useMemo(() => materiasPorArea(disponibles)[0]?.materias[0] ?? '', [disponibles]);
  const materia = abierta || primera;
  const grupos = useMemo(() => {
    const delSemestre = gruposDe(disponibles, materia);
    return delSemestre.length ? delSemestre : gruposDe(oferta, materia);
  }, [disponibles, oferta, materia]);

  // Cada pantalla empieza desde arriba.
  const zona = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    zona.current?.scrollTo(0, 0);
  }, [pantalla, modo, pestana]);

  function ir(nueva: Pantalla, nuevoModo: Modo = modo) {
    if (nuevoModo !== modo) analiticas.cambiarModo(nuevoModo);
    setModo(nuevoModo);
    setPantalla(nueva);
    setPrevia(null);
    setHoja(false);
    setPestana('materias');
  }

  function abrirMateria(asignatura: string) {
    setAbierta(asignatura);
    setPrevia(null);
    setHoja(true);
    setPestana('materias');
  }

  async function generar(seleccion: Bolsa = bolsa) {
    if (!(await generador.generar(seleccion))) return;
    analiticas.cambiarModo('resultados');
    ir('opciones');
  }

  const coloresBolsa = useMemo(() => {
    const uno = Object.values(bolsa).map((g) => g[0]);
    const colores = completarColores({}, uno);
    return Object.fromEntries(uno.map((c) => [c.asignatura, colores[c.id_unico]]));
  }, [bolsa]);

  function elegidaDe(asignatura: string): Elegida | null {
    if (modo === 'auto') {
      const marcados = bolsa[asignatura];
      if (!marcados) return null;
      const color = coloresBolsa[asignatura];
      return { texto: plural(marcados.length, 'profesor marcado', 'profesores marcados'), color, borde: bordeDe(color) };
    }
    const curso = cursos.find((c) => c.asignatura === asignatura);
    if (!curso) return null;
    const color = estado.colores[curso.id_unico] ?? PALETA[0];
    return { texto: `Grupo ${curso.grupo} · ${nombreProfesor(curso)}`, color, borde: bordeDe(color) };
  }

  function elegir(curso: Curso) {
    if (modo === 'auto') {
      acciones.alternarCandidato(curso);
      return;
    }
    const seQuita = cursos.some((c) => c.id_unico === curso.id_unico);
    acciones.alternarCurso(curso);
    avisar(seQuita ? `Grupo ${curso.grupo} quitado` : `Grupo ${curso.grupo} agregado`);
    if (!seQuita) setHoja(false);
  }

  const marcados = bolsa[materia] ?? [];
  const situacionDe = (curso: Curso) => {
    if (modo === 'manual') return situacionDeGrupo(curso, cursos, actividades);
    // En el automático solo importa si choca con las actividades extra.
    const conflictos = obtenerChoques(curso, actividades);
    const elegido = marcados.some((c) => c.id_unico === curso.id_unico);
    return { estado: elegido ? 'inscrita' : conflictos.length ? 'traslape' : 'default', conflictos } as const;
  };

  const nMaterias = Object.keys(bolsa).length;

  return (
    <div className="espacio" data-pestana={pestana} data-hoja={hoja || undefined} data-pantalla={pantalla}>
      <Barra
        semestre={semestre}
        alCambiarSemestre={(nuevo) => {
          acciones.cambiarSemestre(nuevo);
          setAbierta('');
          ir('elegir');
        }}
        modo={pantalla === 'listo' && final ? final.modo : modo}
        alCambiarModo={(nuevo) => ir('elegir', nuevo)}
        alSalir={alSalir}
        alAyudar={() => {
          analiticas.herramienta('ver_normativa', { mode: modo });
          setAyuda(true);
        }}
      />
      <AvisosGuardado avisos={avisos} />
      {!guardado && (
        <p className="sin-guardar" role="alert">
          Tu navegador no permite guardar. El horario se perderá al cerrar la página.
        </p>
      )}

      <div className="espacio__zona" ref={zona}>
        {pantalla === 'elegir' && (
          <main className="paneles paneles--elegir">
            <h1 className="visually-hidden">{modo === 'manual' ? 'Modo manual' : 'Modo automático'}</h1>
            <Materias
              key={semestre}
              disponibles={disponibles}
              activa={materia}
              elegidaDe={elegidaDe}
              requerida={modo === 'manual' && semestre === '4' ? faltanteACA(cursos) : null}
              alAbrir={abrirMateria}
            >
              <Actividades
                actividades={actividades}
                alAgregar={(datos) => acciones.agregarActividad(datos, modo)}
                alQuitar={acciones.quitarActividad}
              />
            </Materias>
            <Profesores
              key={`${modo}${materia}`}
              modo={modo}
              semestre={semestre}
              materia={materia}
              grupos={grupos}
              situacionDe={situacionDe}
              alElegir={elegir}
              alCambiar={(curso, conflictos) => {
                acciones.resolverTraslape(curso, conflictos);
                avisar('Cambio hecho. Puedes deshacerlo.');
                setHoja(false);
              }}
              alPrevisualizar={modo === 'manual' ? setPrevia : undefined}
              alCerrar={() => {
                setHoja(false);
                setPrevia(null);
              }}
            />
            {modo === 'manual' ? (
              <Manual
                estado={estado}
                cursos={cursos}
                acciones={acciones}
                previa={previa}
                alAbrir={(c) => abrirMateria(c.asignatura)}
                avisar={avisar}
                alConfirmar={() => {
                  acciones.confirmarHorario();
                  setFinal({ cursos: [...cursos, ...actividades], colores: estado.colores, modo });
                  ir('listo');
                }}
              />
            ) : (
              <Selecciones
                bolsa={bolsa}
                colorDe={(m) => coloresBolsa[m]}
                alQuitar={acciones.quitarDeBolsa}
                alDesmarcar={acciones.alternarCandidato}
                alVaciar={() => {
                  if (confirm('¿Vaciar tus selecciones?')) acciones.vaciarBolsa();
                }}
                alGenerar={() => generar()}
              />
            )}
          </main>
        )}

        {/* Se oculta en lugar de quitarse para conservar los filtros al volver del horario final. */}
        {corrida && corrida.resultados.length > 0 && (
          <div hidden={pantalla !== 'opciones'}>
            <Opciones
              key={corrida.id}
              corrida={corrida}
              alAjustar={(indice, horario) => {
                acciones.transferir(indice, horario);
                avisar('Ya puedes ajustarlo. Si quieres tu horario anterior, usa deshacer.');
                ir('elegir', 'manual');
                setPestana('horario');
              }}
              alConfirmar={(horario) => {
                const extras = horario.filter((c) => c.esActividad);
                analiticas.guardarHorario({
                  cursos: horario, actividades: corrida.actividades, semestre, modo: 'auto', confirmado: true,
                });
                const materias = horario.filter((c) => !c.esActividad);
                setFinal({ cursos: [...materias, ...extras], colores: coloresDeOpcion(materias), modo: 'auto' });
                ir('listo');
              }}
            />
          </div>
        )}
        {pantalla === 'opciones' && corrida?.resultados.length === 0 && (
          <SinHorarios
            corrida={corrida}
            alVolver={() => ir('elegir')}
            alQuitar={(asignatura) => {
              const { [asignatura]: _quitada, ...resto } = bolsa;
              acciones.quitarDeBolsa(asignatura);
              generar(resto);
            }}
          />
        )}

        {pantalla === 'listo' && final && (
          <Listo
            {...final}
            alEditar={() => (final.modo === 'auto' && corrida ? ir('opciones', 'auto') : ir('elegir', final.modo))}
            alEmpezarOtro={() => {
              if (!confirm('¿Empezar otro horario? Se quitará lo que elegiste en los dos modos.')) return;
              acciones.limpiarHorario();
              acciones.vaciarBolsa();
              alSalir();
            }}
          />
        )}
      </div>

      {/* Parte baja en celular */}
      {pantalla === 'elegir' && (
        <div className="pie-celular">
          {modo === 'manual' ? (
            <Creditos total={sumarCreditos(cursos)} semestre={semestre} />
          ) : (
            <button type="button" className="boton boton--principal" disabled={!nMaterias} onClick={() => generar()}>
              Generar horarios
            </button>
          )}
          <nav aria-label="Secciones">
            <button type="button" aria-current={pestana === 'materias' ? 'page' : undefined} onClick={() => setPestana('materias')}>
              <i className="bi bi-search" aria-hidden="true"></i> Seleccionar
            </button>
            <button type="button" aria-current={pestana === 'horario' ? 'page' : undefined} onClick={() => setPestana('horario')}>
              <i className={`bi ${modo === 'manual' ? 'bi-calendar3' : 'bi-ui-checks'}`} aria-hidden="true"></i>{' '}
              {modo === 'manual' ? `Ver horario (${cursos.length})` : `Mis selecciones (${nMaterias})`}
            </button>
          </nav>
        </div>
      )}

      {aviso && (
        <div className="aviso-breve" role="status">
          {aviso}
        </div>
      )}
      {progreso && (
        <div className="generando" role="alertdialog" aria-label="Generando horarios">
          <div>
            <h2>Generando horarios</h2>
            <progress max={100} value={progreso.porcentaje}></progress>
            <p>{plural(progreso.validas, 'horario encontrado', 'horarios encontrados')}</p>
            <button type="button" className="boton" onClick={generador.cancelar}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {ayuda && (
        <Ayuda modo={modo} decision={decision} alCambiarDecision={alCambiarDecision} alCerrar={() => setAyuda(false)} />
      )}
      <Normativa />
    </div>
  );
}

/** Mensaje que desaparece solo. */
function useAviso(): [string, (texto: string) => void] {
  const [aviso, setAviso] = useState({ texto: '', vez: 0 });
  useEffect(() => {
    if (!aviso.texto) return undefined;
    const espera = setTimeout(() => setAviso((a) => ({ ...a, texto: '' })), 2800);
    return () => clearTimeout(espera);
  }, [aviso.vez, aviso.texto]);
  const avisar = useCallback((texto: string) => setAviso((a) => ({ texto, vez: a.vez + 1 })), []);
  return [aviso.texto, avisar];
}
