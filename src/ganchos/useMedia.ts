import { useCallback, useSyncExternalStore } from 'react';

/** Dice si se cumple una consulta de CSS, como "(max-width: 760px)". */
export function useMedia(consulta: string): boolean {
  const suscribir = useCallback(
    (avisar: () => void) => {
      const media = window.matchMedia(consulta);
      media.addEventListener('change', avisar);
      return () => media.removeEventListener('change', avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches);
}
