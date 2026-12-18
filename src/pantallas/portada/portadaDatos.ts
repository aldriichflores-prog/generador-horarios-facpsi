// Datos del dibujo de la portada: la letra psi hecha con bloques de horario.

export const COLORES = ['#6FB1FF', '#F2BE3A', '#3FCFA0', '#FF8A6B', '#B98CFF', '#FFFFFF', '#FF9CCB'];

/** Cada bloque: columna (1 a 5), primer renglón, renglones que ocupa, materia (0 a 6, también su color) y redondeo. */
export const BLOQUES: [columna: number, renglon: number, alto: number, materia: number, redondeo: string][] = [
  [1, 2, 5, 0, '12px'],
  [1, 7, 5, 1, '12px 12px 12px 64px'],
  [2, 11, 5, 2, '12px 12px 12px 64px'],
  [3, 1, 5, 3, '12px'],
  [3, 6, 5, 4, '12px'],
  [3, 11, 5, 5, '12px'],
  [3, 16, 4, 0, '12px'],
  [3, 20, 4, 6, '12px'],
  [4, 11, 5, 1, '12px 12px 64px 12px'],
  [5, 2, 6, 4, '12px'],
  [5, 8, 4, 2, '12px 12px 64px 12px'],
];

/** Siete materias de la oferta 2026-2 por semestre. Sin semestre elegido se usan las de 3.º */
export const MATERIAS: Record<string, string[]> = {
  '1': [
    'Identidad universitaria',
    'Historia de la psicología',
    'Modelos en psicología clínica',
    'Bases biológicas de la conducta',
    'Teoría computacional de la mente',
    'Psicología social de la interacción',
    'Género, feminismos y violencia',
  ],
  '2': [
    'Transdisciplina I',
    'Neurobiología y adaptación',
    'Aprendizaje y conducta adaptativa I',
    'Teoría psicogenética constructivista',
    'Aproximaciones al proceso salud-enfermedad',
    'Introducción a la metodología',
    'Transdisciplina I',
  ],
  '3': [
    'Ciclo de vida',
    'Método clínico',
    'Transdisciplina II',
    'Taller de psicofisiología',
    'Psicología social de los grupos',
    'Medición y evaluación psicológica',
    'Aprendizaje y conducta adaptativa II',
  ],
  '4': [
    'Neurocognición',
    'Teoría sociocultural',
    'Filosofía de la psicología',
    'Prácticas de psicobiología',
    'Psicología social de lo colectivo',
    'Comprensión de la realidad social I',
    'Aprendizaje y conducta adaptativa III',
  ],
  '5': [
    'Bioética',
    'Metodología',
    'Evaluación social',
    'Psicodiagnóstico I',
    'Evaluación educativa',
    'Métodos en neurociencias',
    'Taller de investigación I',
  ],
  '6': [
    'Ética profesional',
    'Psicodiagnóstico II',
    'Investigación social',
    'Fuentes de información',
    'Psicodinámica de grupos',
    'Psicofisiología del sueño',
    'Integración de personal I',
  ],
  '7': [
    'Bioestadística',
    'Análisis semiótico',
    'Relaciones laborales',
    'Análisis del discurso',
    'Integración de personal II',
    'Taller de investigación III',
    'Estrategias de intervención',
  ],
  '8': [
    'Psicogerontología',
    'Desarrollo curricular',
    'Neuropsicología básica',
    'Metrología psicológica',
    'Genética de la conducta',
    'Psicofisiología clínica',
    'Intervención en niños I',
  ],
  adicional: [
    'Ética profesional',
    'Psicodiagnóstico II',
    'Investigación social',
    'Fuentes de información',
    'Psicogerontología',
    'Desarrollo curricular',
    'Neuropsicología básica',
  ],
};
