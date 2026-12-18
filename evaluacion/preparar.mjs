// Busca con las cinco versiones y genera calificar.html. Usa las mismas funciones que la página.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { URL_BUSCADOR } from '../src/datos/config.ts';
import { sinAcentos } from '../src/logica/nombres.ts';
import { buscarProgramas } from '../src/logica/programas/busqueda.ts';
import { buscarPorSignificado } from '../src/logica/programas/puntajes.ts';
import { dependenciaVisible, oracionNormal } from '../src/logica/programas/textos.ts';
import { armarVectores } from '../src/logica/programas/vectores.ts';
import { correr, ErrorEvaluacion, leerBusquedas, leerJSON, PRIMEROS, ruta, VERSIONES } from './comun.mjs';

const VECTORES = 'vectores-busquedas.json';
const LARGO_MAXIMO = 200; // el mismo de sada-buscador
const PAUSA = 650; // ms entre peticiones: el Worker permite 100 por minuto

const leerDatos = (archivo) => readFileSync(ruta(`../public/programas/${archivo}`));
const aBuffer = (archivo) => new Uint8Array(leerDatos(archivo)).buffer;

async function pedirVector(texto) {
  let respuesta;
  try {
    respuesta = await fetch(URL_BUSCADOR, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ texto }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ErrorEvaluacion(`No hubo respuesta del buscador para "${texto}". Revisa tu conexión y vuelve a correrlo.`);
  }
  if (!respuesta.ok) {
    throw new ErrorEvaluacion(`El buscador respondió ${respuesta.status} para "${texto}". Espera un minuto y vuelve a correrlo.`);
  }
  return (await respuesta.json().catch(() => null))?.vector;
}

/** Vectores de las búsquedas. Los que ya se pidieron se leen del archivo. */
async function obtenerVectores(busquedas, dimensiones) {
  if (!URL_BUSCADOR) throw new ErrorEvaluacion('URL_BUSCADOR está vacía en src/datos/config.ts.');
  const guardados = existsSync(ruta(VECTORES)) ? leerJSON(VECTORES) : {};
  const faltan = busquedas.filter((b) => !guardados[b]);
  for (const [i, busqueda] of faltan.entries()) {
    if (i) await new Promise((listo) => setTimeout(listo, PAUSA));
    const vector = await pedirVector(busqueda);
    if (!Array.isArray(vector) || vector.length !== dimensiones || !vector.every(Number.isFinite)) {
      throw new ErrorEvaluacion(`El buscador no devolvió un vector válido para "${busqueda}".`);
    }
    guardados[busqueda] = vector;
    writeFileSync(ruta(VECTORES), JSON.stringify(guardados)); // así no se pierde lo ya pedido
  }
  console.log(`Vectores: ${faltan.length} pedidos al buscador, ${busquedas.length - faltan.length} ya guardados`);
  return guardados;
}

/** Número que depende solo del texto: da un orden al azar que siempre es el mismo. */
function azar(texto) {
  let n = 2166136261;
  for (const letra of texto) n = Math.imul(n ^ letra.codePointAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  n = Math.imul(n ^ (n >>> 13), 3266489909);
  return (n ^ (n >>> 16)) >>> 0;
}

await correr(async () => {
  const busquedas = leerBusquedas();
  if (!busquedas.length) throw new ErrorEvaluacion('busquedas.txt está vacío.');
  const larga = busquedas.find((b) => b.length > LARGO_MAXIMO);
  if (larga) throw new ErrorEvaluacion(`Esta búsqueda pasa de ${LARGO_MAXIMO} caracteres: "${larga.slice(0, 60)}…"`);

  // Mismo orden que src/datos/cargarProgramas.ts: decide los empates.
  const programas = JSON.parse(leerDatos('programas.json')).sort((a, b) => b.disponibles - a.disponibles);
  const porId = new Map(programas.map((p) => [p.id, p]));
  const vectores = armarVectores(
    JSON.parse(leerDatos('vectores.json')),
    aBuffer('vectores_programas.bin'),
    aBuffer('vectores_actividades.bin'),
  );
  const consultas = await obtenerVectores(busquedas, vectores.dimensiones);

  // Con el mismo nombre y dependencia se califican una sola vez.
  const grupoDe = (id) => sinAcentos(`${porId.get(id).nombre}|${porId.get(id).dependencia}`);

  const preparacion = busquedas.map((busqueda) => {
    const resultados = {};
    for (const { clave, peso } of VERSIONES) {
      const lista =
        peso === null
          ? buscarProgramas(busqueda, programas)
          : buscarPorSignificado(busqueda, consultas[busqueda], programas, vectores, peso);
      resultados[clave] = lista.slice(0, PRIMEROS).map(({ id }) => ({ id, grupo: grupoDe(id), nombre: porId.get(id).nombre }));
    }
    return { busqueda, resultados };
  });

  const hoja = preparacion.map(({ busqueda, resultados }) => {
    const ids = Object.values(resultados).flat().map((r) => r.id).sort();
    const unicos = new Map(ids.map((id) => [grupoDe(id), porId.get(id)]));
    return {
      busqueda,
      programas: [...unicos]
        .sort(([a], [b]) => azar(`${busqueda}|${a}`) - azar(`${busqueda}|${b}`))
        .map(([grupo, p]) => ({
          grupo,
          nombre: p.nombre,
          dependencia: dependenciaVisible(p),
          objetivo: oracionNormal(p.objetivo),
          actividades: p.actividades.map(oracionNormal),
        })),
    };
  });

  const plantilla = readFileSync(ruta('plantilla.html'), 'utf8');
  const datos = JSON.stringify(hoja).replaceAll('<', '\\u003c');
  writeFileSync(ruta('calificar.html'), plantilla.replace('"DATOS"', () => datos));
  writeFileSync(ruta('preparacion.json'), JSON.stringify(preparacion, null, 1));

  const total = hoja.reduce((suma, h) => suma + h.programas.length, 0);
  console.log(`Listo: ${busquedas.length} búsquedas y ${total} programas por calificar.`);
  console.log('Abre evaluacion/calificar.html con doble clic.');
});
