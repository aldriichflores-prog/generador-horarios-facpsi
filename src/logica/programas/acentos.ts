// Palabras que SIASSyPP escribe sin acento. Para agregar una, escríbela ya corregida y en minúsculas.
// Se comparan palabras completas, así que cada plural o femenino va aparte.
import { sinAcentos } from '../nombres.ts';

const PALABRAS = `
  académica académico acción actualización administración alcaldía análisis antropología antropológicas aplicación aragón
  área áreas asesoría atención autónoma
  bibliográfica biología biomédicas búsqueda
  calificación cámara canalización cancerología capacitación cardiología cáritas científica científico climático clínica
  clínicas clínico clínicos comisión comunicación conciliación concepción conservación consejería construcción contaduría
  coordinación creación crédito
  defensoría detección diagnóstico diagnósticos didáctico didácticos difusión dirección discusión diseño división divulgación
  ecología economía edición educación ejército elaboración electrónica energía enfermería estadística evaluación exámenes
  federación filológicas filosofía física fisiología fiscalía formación fundación
  género genómica geofísica geografía geología gestión gobernación
  hábitos histórico
  información ingeniería innovación institución integración interpretación intervención investigación
  jardín jurídica jurídicas
  línea logística
  matemáticas medición médica médicas médico méxico metodología migración modificación museografía música
  neurobiología nutrición
  obregón operación organización orientación
  participación pedagogía pedagógica pediatría perinatología periodística petróleo petroquímica planeación pláticas población
  política políticas politécnico presentación prevención previsión procuraduría promoción protección psicología psicológica
  psicológicas psicológico psicológicos psicométricas psicométricos psicopedagógico psicoeducación psicopedagogía
  psiquiátrico psiquiatría pública público públicas públicos
  química
  realización redacción rehabilitación reinserción relación república revisión
  salón sección secretaría selección sensibilización simulación situación sociología solución subdirección supervisión
  técnica técnicas técnico tecnología televisión teórico titulación
  víctimas visión
  juárez álvarez álvaro ángel atizapán chávez chimalhuacán domínguez hipódromo millán tomás zubirán
`;

const ACENTUADAS = new Map(
  PALABRAS.trim()
    .split(/\s+/)
    .map((palabra) => [sinAcentos(palabra), palabra]),
);

/** Pone los acentos que faltan sin cambiar mayúsculas ni minúsculas. */
export const conAcentos = (texto: string): string =>
  texto.replace(/\p{L}+/gu, (palabra) => {
    const bien = ACENTUADAS.get(palabra.toLowerCase());
    if (!bien) return palabra;
    if (palabra === palabra.toUpperCase()) return bien.toUpperCase();
    return palabra[0] === palabra[0].toUpperCase() ? bien[0].toUpperCase() + bien.slice(1) : bien;
  });
