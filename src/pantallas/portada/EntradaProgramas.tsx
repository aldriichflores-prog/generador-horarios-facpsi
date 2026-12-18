import type { MouseEvent } from 'react';
import { irAProgramas } from '../../ganchos/useRuta.ts';

/** Botón de la portada hacia Servicio social y prácticas. No depende del semestre ni de los horarios. */
export default function EntradaProgramas() {
  function entrar(e: MouseEvent) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // en otra pestaña o ventana
    e.preventDefault();
    irAProgramas();
  }

  return (
    <a className="prog" href="#/programas" onClick={entrar}>
      <span className="prog__barras" aria-hidden="true">
        <i style={{ background: '#FF8A6B', height: '60%' }}></i>
        <i style={{ background: '#6FB1FF', height: '100%' }}></i>
        <i style={{ background: '#FF9CCB', height: '45%' }}></i>
      </span>
      <span className="prog__texto">
        <b>Servicio social y prácticas</b>
        <small>Encuentra un programa por lo que te gustaría hacer.</small>
      </span>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
    </a>
  );
}
