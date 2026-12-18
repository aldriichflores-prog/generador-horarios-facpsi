import { Component, type ReactNode } from 'react';
import { irAPortada } from '../ganchos/useRuta.ts';

interface Props {
  /** Si falló, qué hacer al reintentar */
  alReintentar?: () => void;
}

/** Lo que se ve mientras bajan los programas, o si fallan. */
export default function CargaProgramas({ alReintentar }: Props) {
  return (
    <div className="psi psi--cargando">
      {alReintentar ? (
        <div role="alert">
          <p>No se pudieron cargar los programas. Revisa tu conexión.</p>
          <button type="button" onClick={alReintentar}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <div className="spinner-border" aria-hidden="true"></div>
          <p role="status">Cargando programas…</p>
        </>
      )}
      <button type="button" className="volver" onClick={irAPortada}>
        Volver a la portada
      </button>
    </div>
  );
}

/** Si el código de la pantalla no baja, ofrece recargar la página. */
export class ErrorProgramas extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  render() {
    if (this.state.fallo) return <CargaProgramas alReintentar={() => location.reload()} />;
    return this.props.children;
  }
}
