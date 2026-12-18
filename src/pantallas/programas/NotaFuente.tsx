import { fechaLarga } from '../../logica/programas/textos.ts';
import type { MetaProgramas } from '../../tiposProgramas.ts';

/** De dónde salen los datos. Va al final de la lista y en la ayuda. */
export default function NotaFuente({ meta }: { meta: MetaProgramas }) {
  return (
    <p className="pg-fuente">
      Datos de{' '}
      <a href={meta.fuente.url} target="_blank" rel="noopener">
        SIASSyPP (DGOAE, UNAM)
      </a>
      , consultados el {fechaLarga(meta.fechaConsulta)}. Confirma ahí los lugares antes de decidir. SADA no es un
      sitio oficial.
    </p>
  );
}
