// Descargas del horario. Las librerías pesadas se cargan solo cuando alguien descarga.
import { DIAS, horarioACSV, horarioACuadricula } from '../logica/exportar.ts';
import type { SheetData } from 'write-excel-file/browser';
import type { Curso, Formato } from '../tipos.ts';

interface Nombres {
  archivo: string;
}

const BASE: Nombres = { archivo: 'Horario_FacPsi_UNAM' };

function descargar(url: string, archivo: string) {
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = archivo;
  enlace.click();
}

async function capturar(hoja: HTMLElement) {
  const { default: html2canvas } = await import('html2canvas');
  return html2canvas(hoja, { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, windowWidth: 1400 });
}

async function descargarPNG(elemento: HTMLElement, { archivo }: Nombres) {
  const lienzo = await capturar(elemento);
  descargar(lienzo.toDataURL('image/png'), `${archivo}.png`);
}

async function descargarPDF(elemento: HTMLElement, { archivo }: Nombres) {
  const [lienzo, { jsPDF }] = await Promise.all([capturar(elemento), import('jspdf')]);
  const pdf = new jsPDF('l', 'mm', 'a4');
  const anchoHoja = pdf.internal.pageSize.getWidth();
  const altoHoja = pdf.internal.pageSize.getHeight();
  const escala = Math.min((anchoHoja - 20) / lienzo.width, (altoHoja - 20) / lienzo.height);
  const ancho = lienzo.width * escala;
  const alto = lienzo.height * escala;
  pdf.addImage(
    lienzo.toDataURL('image/png'), 'PNG', (anchoHoja - ancho) / 2, (altoHoja - alto) / 2, ancho, alto,
    undefined, 'FAST',
  );
  pdf.save(`${archivo}.pdf`);
}

function descargarCSV(cursos: Curso[], { archivo }: Nombres) {
  // El primer carácter (BOM) hace que Excel lea bien los acentos.
  const contenido = new Blob(['﻿', horarioACSV(cursos)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(contenido);
  descargar(url, `${archivo}.csv`);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function descargarExcel(cursos: Curso[], { archivo }: Nombres) {
  const { default: escribirExcel } = await import('write-excel-file/browser');
  const { filas, bloques } = horarioACuadricula(cursos);
  const hoja: SheetData = [
    ['Hora', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].map((value) => ({
      value,
      fontWeight: 'bold' as const,
    })),
    ...filas.map((hora) => [{ value: hora }, ...DIAS.map(() => null)]),
  ];
  bloques.forEach(({ fila, columna, alto, texto }) => {
    hoja[fila + 1][columna + 1] = {
      value: texto, rowSpan: alto, wrap: true, alignVertical: 'center', align: 'center',
    };
  });
  await escribirExcel(hoja, {
    columns: [{ width: 15 }, ...DIAS.map(() => ({ width: 25 }))],
    sheet: 'Horario Visual',
  }).toFile(`${archivo}.xlsx`);
}

/**
 * Descarga un horario. `elemento` es la hoja que se captura para PDF y PNG.
 * @returns true si se creó el archivo
 */
export async function descargarHorario(
  formato: Formato,
  { elemento, cursos, ...opciones }: Partial<Nombres> & { elemento: HTMLElement | null; cursos: Curso[] },
): Promise<boolean> {
  const nombres = { ...BASE, ...opciones };
  const soloCursos = cursos.filter((c) => !c.esActividad);
  if (!soloCursos.length && (formato === 'csv' || formato === 'excel')) {
    alert('No hay horario para exportar.');
    return false;
  }
  try {
    if (formato === 'pdf' && elemento) await descargarPDF(elemento, nombres);
    if (formato === 'png' && elemento) await descargarPNG(elemento, nombres);
    if (formato === 'csv') descargarCSV(soloCursos, nombres);
    if (formato === 'excel') await descargarExcel(soloCursos, nombres);
    return true;
  } catch (e) {
    console.error(e);
    alert('No se pudo crear el archivo. Revisa tu conexión e inténtalo de nuevo.');
    return false;
  }
}
