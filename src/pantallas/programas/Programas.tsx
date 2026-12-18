import { useEffect, useState } from 'react';
import CargaProgramas from '../../componentes/CargaProgramas.tsx';
import { cargarProgramas } from '../../datos/cargarProgramas.ts';
import type { DatosProgramas } from '../../tiposProgramas.ts';
import Explorador from './Explorador.tsx';
import '../../estilos/programas.css';

interface Props {
  /** Programa que pide la dirección, o null */
  id: string | null;
}

/** Sección "Servicio social y prácticas": baja los datos y luego muestra el buscador. */
export default function Programas({ id }: Props) {
  const [datos, setDatos] = useState<DatosProgramas | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (error) return;
    cargarProgramas().then(setDatos, (e) => {
      console.error(e);
      setError(true);
    });
  }, [error]);

  if (datos) return <Explorador datos={datos} id={id} />;
  return <CargaProgramas alReintentar={error ? () => setError(false) : undefined} />;
}
