import type { CSSProperties } from 'react';
import { hayChoque } from '../../../logica/choques.ts';
import { bordeDe } from '../../../logica/colores.ts';
import { DIAS } from '../../../logica/exportar.ts';
import { apellido, nombreCorto, nombreMateria } from '../../../logica/nombres.ts';
import { minutosAHora, normalizarDia } from '../../../logica/tiempo.ts';
import type { Colores, Curso } from '../../../tipos.ts';

const ETIQUETAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

interface Props {
  /** Materias y actividades extra */
  cursos: Curso[];
  colores: Colores;
  /** Grupo que el alumno está por elegir: se dibuja punteado */
  previa?: Curso | null;
  alAbrir?: (curso: Curso) => void;
  /** "corta" solo muestra el nombre breve; "completa" no se abrevia ni en celular */
  forma?: 'corta' | 'completa';
}

/** Tabla dinámica: la semana con un bloque por clase. */
export default function Semana({ cursos, colores, previa = null, alAbrir, forma }: Props) {
  const sesiones = [...cursos, ...(previa ? [previa] : [])].flatMap((c) => c.sesiones);
  const desde = Math.min(420, ...sesiones.map((s) => Math.floor(s.min_inicio / 60) * 60));
  const hasta = Math.max(1260, ...sesiones.map((s) => Math.ceil(s.min_fin / 60) * 60));
  // El sábado solo ocupa espacio cuando hay algo ese día.
  const dias = sesiones.some((s) => normalizarDia(s.dia) === 'SABADO') ? 6 : 5;
  const horas = Array.from({ length: (hasta - desde) / 60 }, (_, i) => desde + i * 60);

  const bloque = (curso: Curso, tipo: 'normal' | 'previa') => {
    const otros = cursos.filter(
      (c) => c.id_unico !== curso.id_unico && (tipo === 'normal' || c.asignatura !== curso.asignatura),
    );
    const choca = hayChoque(curso, otros);
    const color = curso.esActividad ? '#ECEEF2' : colores[curso.id_unico];
    const nombre = curso.esActividad ? curso.asignatura : nombreMateria(curso.asignatura);
    return curso.sesiones.map((s) => {
      const dia = DIAS.indexOf(normalizarDia(s.dia));
      if (dia < 0) return null;
      const estilo = {
        '--dia': dia,
        '--arriba': (s.min_inicio - desde) / 60,
        '--alto': (s.min_fin - s.min_inicio) / 60,
        ...(tipo === 'normal' && { background: color, borderColor: bordeDe(color) }),
      } as CSSProperties;
      const clase = `bloque${tipo === 'previa' ? ' bloque--previa' : ''}${choca ? ' bloque--choca' : ''}`;
      const contenido = (
        <>
          <span className="bloque__nombre">
            {choca && 'Traslape: '}
            {nombre}
          </span>
          <span className="bloque__corto">
            {curso.esActividad ? curso.asignatura : nombreCorto(curso.asignatura)}
          </span>
          <span className="bloque__detalle">
            {curso.esActividad ? 'Actividad extra' : `Gpo ${curso.grupo} · ${apellido(curso)}`}
          </span>
        </>
      );
      const llave = `${tipo}${curso.id_unico}${s.dia}${s.inicio}`;
      const titulo = `${nombre}, ${s.inicio} a ${s.fin}`;
      return alAbrir && tipo === 'normal' && !curso.esActividad ? (
        <button key={llave} type="button" className={clase} style={estilo} title={titulo} onClick={() => alAbrir(curso)}>
          {contenido}
        </button>
      ) : (
        <div key={llave} className={clase} style={estilo} title={titulo}>
          {contenido}
        </div>
      );
    });
  };

  return (
    <div
      className={`semana${forma ? ` semana--${forma}` : ''}`}
      style={{ '--dias': dias, '--horas': horas.length } as CSSProperties}
    >
      <div className="semana__dias">
        {ETIQUETAS.slice(0, dias).map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="semana__horas">
        {horas.map((m) => (
          <span key={m}>{minutosAHora(m)}</span>
        ))}
      </div>
      <div className="semana__cuerpo">
        {horas.map((m, i) => (
          <span key={m} className="semana__renglon" style={{ '--i': i } as CSSProperties}></span>
        ))}
        {ETIQUETAS.slice(0, dias).map((d, i) => (
          <span key={d} className="semana__columna" style={{ '--i': i } as CSSProperties}></span>
        ))}
        {cursos.map((c) => bloque(c, 'normal'))}
        {previa && bloque(previa, 'previa')}
      </div>
    </div>
  );
}
