import { BLOQUES, COLORES, MATERIAS } from './portadaDatos.ts';

/** La letra psi hecha con bloques de horario. Es decorativa. */
export default function Dibujo({ semestre }: { semestre: string }) {
  const materias = MATERIAS[semestre] ?? MATERIAS['3'];
  return (
    <div className="der" aria-hidden="true">
      {/* Con otro key los bloques vuelven a caer */}
      <div className="rej" key={semestre}>
        {BLOQUES.map(([columna, renglon, alto, materia, redondeo], i) => (
          <div
            key={i}
            className="bl"
            style={{
              gridColumn: columna,
              gridRow: `${renglon} / span ${alto}`,
              borderRadius: redondeo,
              background: COLORES[materia],
              animationDelay: `${(i * 0.055).toFixed(3)}s`,
            }}
          >
            {materias[materia]}
          </div>
        ))}
      </div>
    </div>
  );
}
