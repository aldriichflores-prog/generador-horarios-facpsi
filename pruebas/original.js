// Ejecuta el app.js original dentro de un navegador simulado para poder compararlo.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
export const filas = JSON.parse(leer('../public/Horarios_Todos_UNAM.json'));

export function abrirOriginal() {
  const dom = new JSDOM(leer('./original/index.html'), {
    runScripts: 'outside-only',
    url: 'https://ejemplo.test/',
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  const contexto = dom.getInternalVMContext();
  const ejecutar = (codigo) => vm.runInContext(codigo, contexto);

  window.fetch = () => new Promise(() => {}); // sin red: los datos se inyectan abajo
  window.alert = () => {};
  window.confirm = () => true;
  window.scrollTo = () => {};
  const esperar = window.setTimeout.bind(window);
  window.setTimeout = (f) => esperar(f, 0); // omite las pausas decorativas

  ejecutar(leer('./original/app.js'));
  window.__filas = JSON.stringify(filas);
  ejecutar('BD_CRUDA = JSON.parse(__filas); procesarDatosCrudos(); PALETA_ORDENADA = [...PALETA_ENTERA]; cargarEstado();');

  return {
    window,
    ejecutar,
    /** Evalúa en el original y trae el valor como datos simples. */
    valor: (expresion) => JSON.parse(ejecutar(`JSON.stringify(${expresion})`)),
    poner(nombre, dato) {
      window.__dato = JSON.stringify(dato);
      ejecutar(`${nombre} = JSON.parse(__dato)`);
    },
  };
}
