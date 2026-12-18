// Solo en desarrollo: muestra lo que se enviaría a Supabase. No sale nada de tu computadora.
import { useEffect, useState } from 'react';
import { enviosSimulados, type EnvioSimulado } from '../../datos/supabase.ts';

export default function EnviosSimulados() {
  const [envios, setEnvios] = useState<EnvioSimulado[]>([]);
  useEffect(() => {
    const agregar = (e: Event) => {
      const { detail } = e as CustomEvent<EnvioSimulado>;
      setEnvios((lista) => [detail, ...lista].slice(0, 30));
    };
    enviosSimulados.addEventListener('envio', agregar);
    return () => enviosSimulados.removeEventListener('envio', agregar);
  }, []);
  return (
    <details className="container my-4 p-3 border rounded small d-none d-md-block">
      <summary>Envíos simulados a Supabase ({envios.length})</summary>
      <ul id="envios" className="mt-2">
        {envios.map((e, i) => (
          <li key={envios.length - i}>
            <details>
              <summary>
                {e.metodo} {e.destino}{' '}
                {Array.isArray(e.datos) && `(${e.datos.map((d) => d.event_type).join(', ')})`}
              </summary>
              <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(e.datos, null, 2)}</pre>
            </details>
          </li>
        ))}
      </ul>
    </details>
  );
}
