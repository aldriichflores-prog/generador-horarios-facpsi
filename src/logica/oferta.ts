import { convertirMinutos } from './tiempo.ts';
import type { Curso, FilaOferta, Sistema } from '../tipos.ts';

/** Agrupa las filas del JSON (una por sesión) en un objeto por grupo. */
export function agruparOferta(filas: FilaOferta[]): Curso[] {
  const grupos: Record<string, Curso> = {};

  filas.forEach((fila) => {
    const semestre = parseInt(String(fila.semestre || 0));
    const asignatura = (fila.asignatura || 'SIN NOMBRE').toString().trim();
    const grupo = (fila.grupo || '0').toString();
    const llave = `${semestre}-${asignatura}-${grupo}`;

    if (!grupos[llave]) {
      grupos[llave] = {
        id_unico: fila.id_unico != null && fila.id_unico !== '' ? fila.id_unico : llave,
        semestre,
        asignatura,
        profesor: (fila.profesor || 'POR ASIGNAR').toString().trim(),
        grupo,
        creditos: parseInt(String(fila.creditos || 0)),
        observaciones: fila.observaciones || '',
        clave: fila.clave || '',
        area: (fila.area || 'GENERAL').toString().trim() || 'GENERAL',
        sesiones: [],
      };
    }

    const dia = fila.dia || 'POR ASIGNAR';
    const inicio = fila.hora_inicio || '00:00';
    const fin = fila.hora_fin || '00:00';

    if (dia !== 'POR ASIGNAR' && inicio !== '00:00') {
      grupos[llave].sesiones.push({
        dia,
        inicio,
        fin,
        min_inicio: convertirMinutos(inicio),
        min_fin: convertirMinutos(fin),
      });
    }
  });

  return Object.values(grupos);
}

/**
 * Grupos disponibles para el semestre elegido.
 * @param semestre "1" a "8" o "adicional"
 * @param sistema  "escolarizado" o "sua" (solo aplica en "adicional")
 */
export function filtrarPorSemestre(
  oferta: Curso[],
  semestre: string,
  sistema: Sistema = 'escolarizado',
): Curso[] {
  if (semestre === 'adicional') {
    return oferta.filter((c) => {
      if (c.semestre !== 6 && c.semestre !== 8) return false;
      const esSUA = parseInt(c.grupo) >= 9000;
      if (sistema === 'escolarizado' && esSUA) return false;
      if (sistema === 'sua' && !esSUA) return false;
      return true;
    });
  }
  const sem = parseInt(semestre);
  // PRINCIPIOS DE SUSTENTABILIDAD es de 8.º, pero también se abre a 6.º.
  return oferta.filter(
    (c) => c.semestre === sem || (c.asignatura === 'PRINCIPIOS DE SUSTENTABILIDAD' && sem === 6),
  );
}

/** Materias por área, en orden alfabético: [{ area, materias: [...] }] */
export function materiasPorArea(cursos: Curso[], busqueda = '') {
  const texto = busqueda.toUpperCase();
  return [...new Set(cursos.map((c) => c.area))]
    .sort()
    .map((area) => ({
      area,
      materias: [...new Set(cursos.filter((c) => c.area === area).map((c) => c.asignatura))]
        .sort()
        .filter((m) => m.toUpperCase().includes(texto)),
    }))
    .filter((a) => a.materias.length > 0);
}
