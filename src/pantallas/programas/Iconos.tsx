import type { ReactNode } from 'react';

const DIBUJOS = {
  regresar: <path d="M19 12H5m6 6-6-6 6-6" />,
  guardar: <path d="M7 4h10v16l-5-4-5 4z" />,
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  filtros: <path d="M4 7h16M7 12h10M10 17h4" />,
  buscar: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  salir: (
    <>
      <path d="M14 5h5v5M19 5l-8 8" />
      <path d="M17 14v5H5V7h5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

interface Props {
  nombre: keyof typeof DIBUJOS;
  lado?: number;
  grosor?: number;
  relleno?: boolean;
}

export default function Icono({ nombre, lado = 18, grosor = 2, relleno = false }: Props) {
  return (
    <svg
      width={lado}
      height={lado}
      viewBox="0 0 24 24"
      fill={relleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {DIBUJOS[nombre]}
    </svg>
  );
}
