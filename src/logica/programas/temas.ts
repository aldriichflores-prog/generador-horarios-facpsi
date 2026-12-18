export interface Tema {
  /** Como viene en los datos (eje) */
  valor: string;
  nombre: string;
  color: string;
}

const COLOR_DESCONOCIDO = '#C9D4F7';

const TEMAS: Tema[] = [
  { valor: 'Salud', nombre: 'Salud', color: '#3FCFA0' },
  { valor: 'Educación', nombre: 'Educación', color: '#6FB1FF' },
  { valor: 'Desarrollo de Investigación', nombre: 'Investigación', color: '#B98CFF' },
  {
    valor: 'Modernización, Automatización y Fortalecimiento de la Administración Pública',
    nombre: 'Administración pública',
    color: '#C9D4F7',
  },
  { valor: 'Ciencia, Tecnología e Innovación', nombre: 'Ciencia y tecnología', color: '#8BE0F5' },
  { valor: 'Desarrollo Social', nombre: 'Desarrollo Social', color: '#FF8A6B' },
  { valor: 'Derechos Humanos, Seguridad Social y Jurídica', nombre: 'Derechos humanos', color: '#FF9CCB' },
  { valor: 'Arte, Cultura y Recreación', nombre: 'Arte y cultura', color: '#F2BE3A' },
  { valor: 'Medio Ambiente y Desarrollo Sustentable', nombre: 'Medio ambiente', color: '#C6E05A' },
  { valor: 'Medios de Comunicación', nombre: 'Medios de Comunicación', color: '#FFB27A' },
  { valor: 'Equipamiento e Infraestructura Urbana y Rural', nombre: 'Infraestructura', color: '#A9B8C9' },
  { valor: 'Seguridad Alimentaria', nombre: 'Seguridad Alimentaria', color: '#9BE3B0' },
];

const POR_VALOR = new Map(TEMAS.map((t) => [t.valor, t]));

export const temaDe = (eje: string): Tema =>
  POR_VALOR.get(eje) ?? { valor: eje, nombre: eje || 'Sin tema', color: COLOR_DESCONOCIDO };

/** Los temas conocidos y, al final, los que aparezcan nuevos en los datos. */
export const temasPresentes = (ejes: string[]): Tema[] => [
  ...TEMAS,
  ...[...new Set(ejes)].filter((eje) => !POR_VALOR.has(eje)).map(temaDe),
];
