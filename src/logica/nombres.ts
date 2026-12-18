// La oferta viene en mayúsculas, sin acentos y abreviada. Aquí se prepara para leerse en pantalla.
// Los datos originales no cambian: las analíticas, el CSV y el Excel usan los de la oferta.
import type { Curso } from '../tipos.ts';

/** Nombre completo y nombre corto (para celular) de cada materia. Agrega aquí las de 5.º a 8.º. */
const MATERIAS: Record<string, [completo: string, corto: string]> = {
  'BASES BIOLOGICAS DE LA CONDUCTA': ['Bases biológicas de la conducta', 'Bases'],
  'GENERO, FIMINIS. VIOLENC. DCHOS. HUMAN': ['Género, feminismos, violencia y derechos humanos', 'Género'],
  'HISTORIA DE LA PSICOLOGIA': ['Historia de la psicología', 'Historia'],
  'IDENTIDAD UNIVERSITARIA': ['Identidad universitaria', 'Identidad'],
  'MODELOS EN PSICOLOGIA CLINICA': ['Modelos en psicología clínica', 'Clínica'],
  'PSICOLOGIA SOCIAL DE LA INTERACC.': ['Psicología social de la interacción', 'Social'],
  'TEORIA COMPUTACIONAL DE LA MENTE': ['Teoría computacional de la mente', 'Teoría'],
  'APRENDIZAJE Y CONDUCTA ADAPTAT.I': ['Aprendizaje y conducta adaptativa I', 'ACA I'],
  'APROXIM.AL PROCES. SALUD-ENFERMEDAD': ['Aproximaciones al proceso salud-enfermedad', 'Salud'],
  'INTROD.A LA METOD.INVESTIG.PSICOL.': ['Introducción a la metodología de la investigación psicológica', 'Método'],
  'NEUROBIOLOGIA Y ADAPTACION': ['Neurobiología y adaptación', 'Neurobio'],
  'TEORIA PSICOGENETICA CONSTRUCTIVIS.': ['Teoría psicogenética constructivista', 'Teoría'],
  'TRANSDISCIPLINA I': ['Transdisciplina I', 'Trans I'],
  'APRENDIZAJE Y CONDUCTA ADAPTAT. II': ['Aprendizaje y conducta adaptativa II', 'ACA II'],
  'CICLO DE VIDA': ['Ciclo de vida', 'Ciclo'],
  'MEDICION Y EVALUACION PSICOLOGICA': ['Medición y evaluación psicológica', 'Medición'],
  'METODO CLINICO': ['Método clínico', 'Clínico'],
  'PSICOLOGIA SOCIAL DE LOS GRUPOS': ['Psicología social de los grupos', 'Social'],
  'TALLER DE PSICOFISIOLOGIA': ['Taller de psicofisiología', 'Taller'],
  'TRANSDISCIPLINA II': ['Transdisciplina II', 'Trans II'],
  'APRENDIZAJE Y CONDUCTA ADAPTAT. III': ['Aprendizaje y conducta adaptativa III', 'ACA III'],
  'APRENDIZAJE Y CONDUCTA ADAPTAT. III (PRACTICA)': ['Aprendizaje y conducta adaptativa III (práctica)', 'ACA práct.'],
  'COMPRENSION DE LA REALIDAD SOC. I': ['Comprensión de la realidad social I', 'Realidad'],
  'FILOSOFIA DE LA PSICOLOGIA': ['Filosofía de la psicología', 'Filosofía'],
  NEUROCOGNICION: ['Neurocognición', 'Neurocog'],
  'PRACTICAS DE PSICOBIOLOGIA': ['Prácticas de psicobiología', 'Psicobio'],
  'PSICOLOGIA SOCIAL DE LO COLECTIVO': ['Psicología social de lo colectivo', 'Social'],
  'TEORIA SOCIOCULTURAL': ['Teoría sociocultural', 'Teoría'],
};

/** Palabras que la oferta trae sin acento (o sin la ñ). */
const ACENTOS: [RegExp, string][] = [
  [/diseo/g, 'diseño'], [/enseanza/g, 'enseñanza'], [/\bninos\b/g, 'niños'], [/\bsueno\b/g, 'sueño'],
  [/\bsenales\b/g, 'señales'], [/cion\b/g, 'ción'], [/sion\b/g, 'sión'], [/logia(s?)\b/g, 'logía$1'],
  [/logic(as?|o)\b/g, 'lógic$1'], [/\betica\b/g, 'ética'], [/bioetica/g, 'bioética'], [/metodo/g, 'método'],
  [/tecnica/g, 'técnica'], [/\bteoria/g, 'teoría'], [/analisis/g, 'análisis'], [/estadistica/g, 'estadística'],
  [/diagnostico/g, 'diagnóstico'], [/genetica/g, 'genética'], [/politica/g, 'política'], [/practica/g, 'práctica'],
  [/dinamica/g, 'dinámica'], [/clinica/g, 'clínica'], [/topicos/g, 'tópicos'], [/publica\b/g, 'pública'],
  [/sistemica/g, 'sistémica'], [/semiotico/g, 'semiótico'], [/terapeutico/g, 'terapéutico'],
  [/\bgenero\b/g, 'género'], [/fisiologico/g, 'fisiológico'], [/pedagogica/g, 'pedagógica'], [/\bbasica/g, 'básica'],
  [/eltrabajo/g, 'el trabajo'], [/disen([oa])/g, 'diseñ$1'], [/ensenanza/g, 'enseñanza'], [/\bninas\b/g, 'niñas'],
  [/\b(imparti|se|esta|realiza|lleva|inicia|trabaja|tend|comenza|acorda|asisti|acudi)ra(n?)\b/g, '$1rá$2'],
  [/\bingles\b/g, 'inglés'], [/\bdias\b/g, 'días'], [/\bmiercoles\b/g, 'miércoles'], [/\bsabado/g, 'sábado'],
  [/busqueda/g, 'búsqueda'], [/bibliografic/g, 'bibliográfic'], [/\bademas\b/g, 'además'], [/\bdespues\b/g, 'después'],
  [/\bacademic/g, 'académic'], [/articulo/g, 'artículo'], [/categoric/g, 'categóric'], [/cientific/g, 'científic'],
  [/electric/g, 'eléctric'], [/\bfisico/g, 'físico'], [/\boptica/g, 'óptica'], [/pediatria/g, 'pediatría'],
  [/cirugia/g, 'cirugía'], [/\beconomia/g, 'economía'], [/teoric/g, 'teóric'], [/\basi\b/g, 'así'], [/\binteres\b/g, 'interés'],
  [/\barea(s?)\b/g, 'área$1'], [/\blinea\b/g, 'línea'], [/\bbasico/g, 'básico'], [/\bpublicas\b/g, 'públicas'],
  [/\bpractico/g, 'práctico'], [/matematic/g, 'matemátic'], [/electronic/g, 'electrónic'], [/\bclasico/g, 'clásico'],
  [/\bclinico/g, 'clínico'], [/\bambito/g, 'ámbito'], [/\bmultiple/g, 'múltiple'], [/psicofisica/g, 'psicofísica'],
  [/estadisticos/g, 'estadísticos'], [/\bvinculo/g, 'vínculo'], [/\bcamara/g, 'cámara'], [/\bjardin\b/g, 'jardín'],
  [/dialogo\b/g, 'diálogo'], [/contemporane/g, 'contemporáne'], [/artistic/g, 'artístic'],
];

const mayusculaInicial = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function legible(texto: string): string {
  let t = texto.toLowerCase();
  ACENTOS.forEach(([mal, bien]) => {
    t = t.replace(mal, bien);
  });
  return mayusculaInicial(
    t
      .replace(/([.,])(?=[a-zñáéíóú])/g, '$1 ')
      .replace(/\b(i{1,3})\b(?=$|:| \()/g, (n) => n.toUpperCase()),
  );
}

export const nombreMateria = (asignatura: string): string => MATERIAS[asignatura]?.[0] ?? legible(asignatura);

export function nombreCorto(asignatura: string): string {
  if (MATERIAS[asignatura]) return MATERIAS[asignatura][1];
  const palabra = legible(asignatura).split(/[ .,]+/).find((p) => p.length > 3) ?? asignatura;
  return mayusculaInicial(palabra.length > 9 ? `${palabra.slice(0, 8)}.` : palabra);
}

const AREAS: Record<string, string> = {
  'Prácticas 6to': 'Prácticas de 6.º',
  TODOS: '',
  'TRONCO COMUN': '',
};
export const nombreArea = (area: string): string => AREAS[area] ?? legible(area);

const nombrePropio = (t: string) =>
  t.toLowerCase().replace(/(^|[\s(])\S/g, (x) => x.toUpperCase()).replace(/Garduno/g, 'Garduño');

const TITULOS: Record<string, string> = {
  PROFESOR: '', PROFESORA: '', DR: 'Dr. ', DRA: 'Dra. ', MTRO: 'Mtro. ', MTRA: 'Mtra. ', LIC: 'Lic. ',
};
const QUIEN_IMPARTE =
  /^(?:LA CLASE|LA ASIGNATURA|IMPARTIRA LA ASIGNATURA)\b.*?\b(PROFESORA?|DRA?|MTR[OA]|LIC)\.? ([A-Z .]+?)( INVITADO DEL .+?)?\.?(?: \((DOCTORANTE)\))?$/;

interface Visible {
  profesor: string;
  /** Observaciones, o vacío */
  nota: string;
}

const vistos = new Map<string, Visible>();

/** Profesor y observaciones de un grupo. Si la oferta dice "pendiente" pero las observaciones nombran a alguien, se usa ese nombre. */
export function visibleDe(curso: Curso): Visible {
  const llave = `${curso.profesor}|${curso.observaciones}`;
  const visto = vistos.get(llave);
  if (visto) return visto;

  const pendiente = /PENDIENTE|POR ASIGNAR/.test(curso.profesor);
  const texto = curso.observaciones.trim();
  let profesor = pendiente ? 'Profesor por asignar' : nombrePropio(curso.profesor);
  let nota = texto.length > 5 ? texto : '';

  const imparte = texto.match(QUIEN_IMPARTE);
  const practicas = texto.match(/PRACTICAS (\d+) Y ?(\d+)/);
  if (imparte && !/ Y | CARGO|ENFOQUE/.test(imparte[2])) {
    const nombre = TITULOS[imparte[1]] + nombrePropio(imparte[2]) + (imparte[4] ? ' (doctorante)' : '');
    const invitado = imparte[3] ? `Invitado del ${nombrePropio(imparte[3].replace(' INVITADO DEL ', '')).replace(/Unam/, 'UNAM').replace(/ De /g, ' de ')}` : '';
    if (pendiente) profesor = nombre;
    nota = pendiente ? invitado : `Imparte: ${nombre}`;
  } else if (practicas) {
    nota = `Le corresponden las prácticas ${practicas[1]} y ${practicas[2]}`;
  }

  const resultado = { profesor, nota };
  vistos.set(llave, resultado);
  return resultado;
}

// ---------- Observaciones ----------

const ENLACES = /(?:https?:\/\/|www\.)\S+/gi;
const CORREOS = /[^\s,;:()]+@[\w.-]*\w/g;
const SIGLAS =
  /\b(?:UNAM|INER|FES|INNN|INAPAM|DGAS|DEPI|UNEME|CECOSAMA|PUIC|PUEDJS|CDMX|EUA|BJ|VIH|COVID|IA|IDE|SPSS|ANOVA|AMC|CCC|DACC|IYAD|II|III|LL|LLL|[B-DF-NP-TV-XZ]|[A-Z]\d{3})\b/g; // al final, letras sueltas y salones
/** Lugares y nombres que la oferta menciona sin un título delante. */
const PROPIOS =
  /\b(?:JULIAN MACGREGOR Y SANCHEZ NAVARRO|AGUSTIN GARCIA CONDE|GUSTAVO A\. ROVIROSA|SANTA URSULA(?: COAPA)?|VERTIZ NARVARTE|COYOACAN|TLALPAN|COPILCO|CONDESA|LA CANDELARIA|CHAMONTOYA|SAN LORENZO|MATEOS PORTILLO|ANA FRANK|DAVILA|DEL CARMEN(?=,)|DELGADO CERVANTES NORMA GEORGINA|LANCASTER|GESELL|EXCELA|MEXICO|R ?STUDIO)\b/g;
/** "DRA. MARIA DEL CARMEN CASTRO", hasta la primera palabra que ya no es nombre. */
const PERSONAS =
  /\b(DRA?|MTR[OA]|LIC|PROF|CAND|PROFESORA?|DOCTORA|DOCTORANTE)\b(\.?)((?: (?!(?:Y|E|O|A|AL|LA|LAS|LOS|EL|EN|ES|SE|CON|POR|PARA|QUE|QUIEN|INVITADO|IMPARTIRA|ESTARA|SERA|ANTES|PREVI[OA]|DRA?|MTR[OA]|LIC)\b)(?:[A-ZÑ]\.(?= )|[A-ZÑ]+(?:-[A-ZÑ]+)?))*)/g;
const conMinusculas = (nombre: string) =>
  nombrePropio(nombre).replace(/ (Del?|Y)(?= |$)/g, (x) => x.toLowerCase()).replace(/-[a-z]/g, (x) => x.toUpperCase());

/** Pasa una observación en mayúsculas a oraciones. Los enlaces, las siglas y los nombres se apartan y regresan al final. */
function notaLegible(texto: string): string {
  if (/[a-zñáéíóú]/.test(texto.replace(ENLACES, ''))) return texto;
  const apartados: string[] = [];
  const apartar = (t: string) => `§${apartados.push(t) - 1}§`;
  const regresar = (t: string) => t.replace(/§(\d+)§/g, (_, i) => apartados[Number(i)]);
  return regresar(
    texto
      .replace(ENLACES, apartar)
      .replace(CORREOS, (t) => apartar(t.toLowerCase()))
      .replace(PROPIOS, (t) => apartar(conMinusculas(t)))
      .replace(PERSONAS, (_, titulo: string, punto: string, nombre: string) =>
        apartar((/^(PROFESOR|DOCTOR)/.test(titulo) ? titulo.toLowerCase() : nombrePropio(titulo)) + punto + conMinusculas(nombre)),
      )
      .replace(SIGLAS, apartar)
      .split(/\.\s+/)
      .map(legible)
      .join('. '),
  );
}

const ETIQUETAS = /\b(PRE-?\s?REQUISITOS?|REQUISITOS?|TEM[AÁ]TICA|TEMA)\s*:/gi;

/** Separa una observación en temática, prerrequisitos y lo demás, sin quitar nada. */
export function partesNota(nota: string): { etiqueta: string; texto: string }[] {
  const partes: { etiqueta: string; texto: string }[] = [];
  const agregar = (etiqueta: string, trozo: string) => {
    const texto = trozo.replace(/^[\s;]+|[\s;]+$/g, ''); // el punto y coma solo separaba las partes
    if (texto) partes.push({ etiqueta, texto: notaLegible(texto) });
  };
  let etiqueta = 'Observaciones';
  let desde = 0;
  for (const marca of nota.matchAll(ETIQUETAS)) {
    agregar(etiqueta, nota.slice(desde, marca.index));
    etiqueta = /^TEM/i.test(marca[1]) ? 'Temática' : 'Prerrequisitos';
    desde = marca.index + marca[0].length;
  }
  agregar(etiqueta, nota.slice(desde));
  return partes;
}

export const nombreProfesor = (curso: Curso): string =>
  curso.esActividad ? 'Actividad extra' : visibleDe(curso).profesor;

/** Para los bloques de la semana: el primer apellido. */
export const apellido = (curso: Curso): string => {
  const nombre = nombreProfesor(curso);
  if (nombre === 'Profesor por asignar') return 'Por asignar';
  // La oferta empieza por el apellido; las observaciones, por el nombre de pila.
  if (nombre === nombrePropio(curso.profesor)) return nombre.split(' ')[0];
  return nombre.replace(/^(Dra?|Mtr[oa]|Lic)\. /, '').split(' ').slice(0, 2).join(' ');
};

const DIAS: Record<string, string> = {
  LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb',
};
const ORDEN = Object.keys(DIAS);

/** Un renglón por cada hora distinta: { dias: "Lun y Vie", hora: "07:00 a 08:30" } */
export function lineasHorario(curso: Curso): { dias: string; hora: string }[] {
  const porHora = new Map<string, string[]>();
  [...curso.sesiones]
    .sort((a, b) => ORDEN.indexOf(a.dia) - ORDEN.indexOf(b.dia))
    .forEach((s) => {
      const hora = `${s.inicio} a ${s.fin}`;
      porHora.set(hora, [...(porHora.get(hora) ?? []), DIAS[s.dia] ?? s.dia]);
    });
  return [...porHora].map(([hora, dias]) => ({ dias: dias.join(' y '), hora }));
}

/** "Lun y Vie, 07:00 a 08:30 · Mié, 10:00 a 12:00" */
export const textoHorario = (curso: Curso): string =>
  lineasHorario(curso).map(({ dias, hora }) => `${dias}, ${hora}`).join(' · ') || 'Sin horario';

export const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** "1 día", "3 días", "1,200 días" */
export const plural = (n: number, uno: string, varios: string) =>
  `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`;
