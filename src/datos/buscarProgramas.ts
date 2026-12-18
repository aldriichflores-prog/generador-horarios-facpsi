import { buscarProgramas as buscarPorPalabras } from '../logica/programas/busqueda.ts';
import { buscarPorSignificado } from '../logica/programas/puntajes.ts';
import type { Programa, ResultadoBusqueda } from '../tiposProgramas.ts';
import { hayBuscador, vectorDe } from './buscador.ts';
import { cargarVectores } from './cargarVectores.ts';

const ESPERA_ARCHIVOS = 10000; // ms. Si tardan más, siguen bajando para la próxima búsqueda

export interface Busqueda {
  texto: string;
  resultados: ResultadoBusqueda[];
  porSignificado: boolean;
}

const vencer = (ms: number) =>
  new Promise<never>((_, fallar) => setTimeout(() => fallar(new Error('Los vectores tardaron demasiado')), ms));

/** Busca por significado y, si algo falla, por palabras. Nunca lanza un error. */
export async function buscarProgramas(texto: string, programas: Programa[]): Promise<Busqueda> {
  if (hayBuscador) {
    try {
      const [consulta, vectores] = await Promise.all([
        vectorDe(texto),
        Promise.race([cargarVectores(), vencer(ESPERA_ARCHIVOS)]),
      ]);
      if (consulta.length !== vectores.dimensiones) throw new Error('Los vectores son de modelos distintos');
      return { texto, resultados: buscarPorSignificado(texto, consulta, programas, vectores), porSignificado: true };
    } catch (e) {
      console.warn('Se buscó por palabras:', e instanceof Error ? e.message : e);
    }
  }
  return { texto, resultados: buscarPorPalabras(texto, programas), porSignificado: false };
}
