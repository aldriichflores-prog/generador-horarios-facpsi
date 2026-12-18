import EntradaProgramas from './EntradaProgramas.tsx';

interface PropsCargando {
  error: boolean;
}

/** Lo que se ve mientras baja la oferta, o si falla. */
export default function PortadaCargando({ error }: PropsCargando) {
  return (
    <div className="psi psi--cargando">
      {error ? (
        <div role="alert">
          <p>No se pudo cargar la oferta de horarios. Revisa tu conexión.</p>
          <button type="button" onClick={() => location.reload()}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <div className="spinner-border" aria-hidden="true"></div>
          <p role="status">Cargando oferta de horarios</p>
        </>
      )}
      <EntradaProgramas />
    </div>
  );
}
