import type { ReactNode } from 'react';

interface Regla {
  titulo: string;
  texto: ReactNode;
  nota?: ReactNode;
}

const REGLAS: Regla[] = [
  {
    titulo: 'Límites y plazos',
    texto: (
      <>
        El sistema permite inscribir hasta <strong>41 créditos</strong> semestrales, con opción a un
        recursamiento adicional. Tienes un margen de tolerancia de 3 a 4 créditos sobre los 310 totales del
        plan.
      </>
    ),
  },
  {
    titulo: 'Optativas y reprobación',
    texto: (
      <>
        Si obtienes <strong>NP o 5</strong> en una optativa, puedes recursar la misma materia o elegir una
        distinta.
      </>
    ),
    nota: (
      <>
        La oferta de optativas es variable; no todas se abren cada semestre. Verifica disponibilidad{' '}
        <a href="http://132.248.25.133/alumno/horarios/publicar/" target="_blank" rel="noreferrer">
          en el sistema oficial
        </a>
        .
      </>
    ),
  },
  {
    titulo: 'Movilidad y planteles externos',
    texto:
      'Las materias cursadas en otros planteles o en programas de movilidad estudiantil aparecen en tu historia académica y son revalidadas según el plan.',
    nota: (
      <>
        <strong>Importante:</strong> Estos créditos suman a tu tope semestral (41
        créditos).
      </>
    ),
  },
];

/** Ventana "Normativa y Créditos". Se abre desde "¿Cómo funciona?". */
export default function Normativa() {
  return (
    <div className="modal fade" id="modalReglas" tabIndex={-1} aria-labelledby="titulo-normativa">
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content normativa">
          <div className="normativa__cabeza">
            <i className="bi bi-journal-bookmark-fill" aria-hidden="true"></i>
            <div>
              <h2 id="titulo-normativa">Normativa de la Facultad de Psicología</h2>
              <p>Requisitos de inscripción por semestre</p>
            </div>
            <button type="button" className="normativa__cerrar" data-bs-dismiss="modal" aria-label="Cerrar">
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          <div className="modal-body normativa__cuerpo">
            <div className="normativa__creditos">
              <Dato nombre="Mínimo recomendado" valor="37" detalle="Carga ideal para terminar en tiempo." />
              <Dato nombre="Máximo del sistema" valor="41" detalle="Tope semestral (+1 recursamiento)." />
            </div>
            <p>
              Los créditos requeridos para 1.º a 4.º semestre difieren de los de 5.º a 8.º. El sistema detecta tu
              rango y aplica los créditos correspondientes.
            </p>
            {REGLAS.map(({ titulo, texto, nota }) => (
              <section key={titulo} className="normativa__regla">
                <h3>{titulo}</h3>
                <p>{texto}</p>
                {nota && <p className="normativa__nota">{nota}</p>}
              </section>
            ))}
          </div>

          <div className="normativa__pie">
            <div>
              <small>CONSULTA OFICIAL</small>
              <a
                className="boton"
                href="http://www.psicologia.unam.mx/programa-completo-de-la-licenciatura-en-psicologia/"
                target="_blank"
                rel="noreferrer"
              >
                Ir al sitio de la Facultad <i className="bi bi-arrow-up-right" aria-hidden="true"></i>
              </a>
            </div>
            <button type="button" className="boton boton--principal" data-bs-dismiss="modal">
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PropsDato {
  nombre: string;
  valor: string;
  detalle: string;
}

function Dato({ nombre, valor, detalle }: PropsDato) {
  return (
    <div className="normativa__dato">
      <span className="normativa__dato-nombre">{nombre}</span>
      <span className="normativa__dato-valor">{valor}</span>
      <span className="normativa__dato-nombre">Créditos</span>
      <span>{detalle}</span>
    </div>
  );
}
