/**
 * Marca mínima que el motor necesita (antes `lib/brand.ts` de Elevia).
 *
 * Adaptación TAS: el generador solo usa `name` y `emergencyLine` para la línea de cierre
 * de los borradores. La marca de la UI vive en `lib/brand.ts` (raíz) y en `app/tokens.css`.
 */
export const BRAND = {
  name: "The Age Society",
  /** Línea nacional de emergencias en Colombia. */
  emergencyLine: "123",
} as const;
