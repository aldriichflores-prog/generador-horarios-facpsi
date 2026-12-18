import { nombreMateria } from '../../../logica/nombres.ts';
import type { AvisosCarga } from '../../../tipos.ts';

/** Lo que cambió en el horario guardado desde la última visita. */
export default function AvisosGuardado({ avisos }: { avisos: AvisosCarga }) {
  const mensajes = [
    avisos.otroPeriodo && 'Tu horario guardado era de otro semestre. Empiezas con uno nuevo.',
    avisos.quitadas.length && `Ya no están en la oferta y se quitaron: ${avisos.quitadas.map(legible).join(', ')}.`,
    avisos.actualizadas.length && `Cambiaron de profesor u horario: ${avisos.actualizadas.map(legible).join(', ')}.`,
  ].filter((m) => typeof m === 'string');
  return mensajes.map((m) => (
    <p key={m} className="sin-guardar" role="alert">
      {m}
    </p>
  ));
}

/** "MATERIA (1001)" → "Materia (1001)" */
const legible = (aviso: string) => aviso.replace(/^(.*) \((\w+)\)$/, (_, m, g) => `${nombreMateria(m)} (${g})`);
