/**
 * PhenoAge desde resultados estructurados (TAS-P03 + motor biological_age).
 *
 * - Solo con los 9 biomarcadores completos de UNA MISMA toma. No se imputa nada.
 * - Unidades del laboratorio colombiano; la conversión vive en lib/protocolos/p03.ts y,
 *   para la PCR (mg/L → mg/dL), dentro del motor.
 * - Validación de plausibilidad del motor: si algo es imposible, NO se calcula.
 * - El resultado es un número para el MÉDICO. Al paciente solo le llega dentro de una
 *   lectura firmada (la base lo exige: lab_readings.reading obligatoria).
 */
import { biologicalAge, validatePhenoLabs, type BiologicalAgeResult, type PhenoAgeLabs } from "./motor/engine/biological_age";
import { ANALITO, PHENO_CODIGOS } from "./protocolos/p03";

export type ResultadoCapturado = { codigo: string; valor: number; unidad: string };

export type PhenoSalida =
  | { estado: "calculado"; resultado: BiologicalAgeResult; entrada: PhenoAgeLabs }
  | { estado: "incompleto"; faltan: string[] }
  | { estado: "implausible"; problemas: string[] }
  | { estado: "sin_edad" };

export function phenoDesdeResultados(edad: number | null, resultados: ResultadoCapturado[]): PhenoSalida {
  if (edad === null || !Number.isFinite(edad)) return { estado: "sin_edad" };
  const porCodigo = new Map(resultados.map((r) => [r.codigo, r]));
  const faltan = PHENO_CODIGOS.filter((c) => !porCodigo.has(c));
  if (faltan.length > 0) return { estado: "incompleto", faltan: faltan.map((c) => ANALITO.get(c)?.nombre ?? c) };
  const entrada = { age: edad } as PhenoAgeLabs;
  for (const c of PHENO_CODIGOS) {
    const a = ANALITO.get(c)!;
    const r = porCodigo.get(c)!;
    if (r.unidad !== a.unidad) return { estado: "implausible", problemas: [`${a.nombre}: unidad ${r.unidad}, se esperaba ${a.unidad}.`] };
    (entrada as Record<string, number>)[a.pheno!.clave] = r.valor * a.pheno!.factor;
  }
  const problemas = validatePhenoLabs(entrada);
  if (problemas.length > 0) return { estado: "implausible", problemas };
  return { estado: "calculado", resultado: biologicalAge(entrada), entrada };
}

export function edadEnFecha(nacimiento: string | null, fecha: string): number | null {
  if (!nacimiento) return null;
  const n = new Date(nacimiento);
  const f = new Date(fecha);
  let e = f.getUTCFullYear() - n.getUTCFullYear();
  if (f.getUTCMonth() < n.getUTCMonth() || (f.getUTCMonth() === n.getUTCMonth() && f.getUTCDate() < n.getUTCDate())) e--;
  return e;
}
