// Único lugar que habla con la base de datos.
import { DOMINIO_REAL, SUPABASE_ANON_KEY, SUPABASE_URL } from './config.ts';

export const ENVIO_REAL = typeof location !== 'undefined' && location.hostname === DOMINIO_REAL;

/** Lo mínimo de `fetch` que se usa aquí; las pruebas lo sustituyen. */
type Respuesta = Pick<Response, 'ok' | 'status' | 'text'>;
type Enviar = (url: string, opciones: RequestInit & { body: string }) => Promise<Respuesta>;

interface OpcionesEnvio {
  prefer?: string | null;
  /** La página se está cerrando: el navegador termina el envío por su cuenta. */
  alSalir?: boolean;
}

export interface EnvioSimulado {
  metodo: string;
  destino: string;
  datos: unknown;
}

/** Copia de lo que se habría enviado, para revisarlo en modo local. */
export const enviosSimulados = new EventTarget();

const simular: Enviar = (url, opciones) => {
  const detail: EnvioSimulado = {
    metodo: opciones.method ?? 'GET',
    destino: url.replace(`${SUPABASE_URL}/rest/v1/`, ''),
    datos: JSON.parse(opciones.body),
  };
  console.info('[SADA local]', detail.metodo, detail.destino, detail.datos);
  enviosSimulados.dispatchEvent(new CustomEvent('envio', { detail }));
  return Promise.resolve({ ok: true, status: 201, text: async () => '' });
};

export function crearClienteSupabase(
  enviar: Enviar = ENVIO_REAL ? (url, opciones) => fetch(url, opciones) : simular,
) {
  async function pedir(
    metodo: string,
    ruta: string,
    datos: unknown,
    { prefer = 'return=minimal', alSalir = false }: OpcionesEnvio = {},
  ): Promise<boolean> {
    try {
      const respuesta = await enviar(`${SUPABASE_URL}/rest/v1/${ruta}`, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          ...(prefer && { Prefer: prefer }),
        },
        body: JSON.stringify(datos),
        ...(alSalir && { keepalive: true }),
      });
      // 409: el registro ya existe (visitante que regresa).
      if (respuesta.ok || respuesta.status === 409) return true;
      console.warn(`[SADA] ${metodo} ${ruta} (${respuesta.status}):`, await respuesta.text());
    } catch (e) {
      console.warn(`[SADA] Error de red (${ruta}):`, e instanceof Error ? e.message : e);
    }
    return false;
  }

  return {
    insertar: (tabla: string, datos: unknown, opciones?: OpcionesEnvio) => pedir('POST', tabla, datos, opciones),
    actualizar: (ruta: string, datos: unknown, opciones?: OpcionesEnvio) => pedir('PATCH', ruta, datos, opciones),
    rpc: (funcion: string, datos: unknown) => pedir('POST', `rpc/${funcion}`, datos, { prefer: null }),
  };
}
