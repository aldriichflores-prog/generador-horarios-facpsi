// Prepara los datos de SIASSyPP para leerse en pantalla. Los originales no cambian.
import { conAcentos } from './acentos.ts';
import type { Programa, TipoPrograma } from '../../tiposProgramas.ts';

const UNAM = 'Universidad Nacional Autónoma de México';
const SIGLAS = new Set(
  (
    'UNAM FES ENES CDMX INEA SEP IMP IMSS ISSSTE DIF CECOFAM CONAFE INAPAM INE IPN UAM SUAYED STUNAM PILARES SADA ' +
    'SPSS APP IA TIC TICS ONG TDAH TEA TCC VIH ITS LGBT LGBTIQ LGBTTTIQ WAIS WISC MMPI DSM PC II III IV VI VII VIII IX'
  ).split(' '),
);

export const nombreTipo = (tipo: TipoPrograma) => (tipo === 'ss' ? 'Servicio social' : 'Prácticas');

export const dependenciaVisible = (p: Programa) => conAcentos(p.dependencia);

/** En la tarjeta: dice "UNAM" si el nombre de la dependencia no lo menciona. */
export function dependenciaEnTarjeta(p: Programa): string {
  const nombre = dependenciaVisible(p);
  return p.institucion.startsWith(UNAM) && !/unam/i.test(nombre) ? `${nombre}, UNAM` : nombre;
}

export const institucionVisible = (p: Programa) => conAcentos(p.institucion).replace(UNAM, 'UNAM');

/** Un texto escrito todo en mayúsculas pasa a oraciones y conserva las siglas conocidas. */
export function oracionNormal(texto: string): string {
  if (texto !== texto.toUpperCase() || !/\p{L}{3}/u.test(texto)) return texto;
  const minusculas = texto.replace(/(?:\p{L}\.){2,}|[\p{L}\d]+/gu, (palabra) =>
    SIGLAS.has(palabra) || /\p{L}\./u.test(palabra) ? palabra : palabra.toLowerCase(),
  );
  return conAcentos(minusculas).replace(/(^[^\p{L}]*|[.?!]\s+)(\p{Ll})/gu, (_, antes: string, letra: string) =>
    antes + letra.toUpperCase(),
  );
}

/** "Copilco, Coyoacán, Ciudad de México" */
export const ubicacion = ({ lugar }: Programa) =>
  [lugar.colonia, lugar.municipio, lugar.entidad]
    .filter((parte, i, partes) => parte && partes.indexOf(parte) === i)
    .map(conAcentos)
    .join(', ');

export function apoyosVisibles(p: Programa): string[] {
  const apoyos = p.apoyos.split(';').map((a) => a.trim()).filter(Boolean);
  return !apoyos.length || /^El programa no contiene apoyos/i.test(apoyos[0]) ? ['Sin apoyos'] : apoyos;
}

/** "2026-12-17" a "17 de diciembre de 2026". Se arma por partes para que la zona horaria no la recorra. */
export function fechaLarga(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}

const llave = (p: Programa) => `${p.tipo}|${p.dependencia}|${p.nombre}`;

/** Ids de los programas que se ven iguales: su tarjeta muestra también la clave. */
export function idsRepetidos(programas: Programa[]): Set<string> {
  const veces = new Map<string, number>();
  programas.forEach((p) => veces.set(llave(p), (veces.get(llave(p)) ?? 0) + 1));
  return new Set(programas.filter((p) => veces.get(llave(p))! > 1).map((p) => p.id));
}
