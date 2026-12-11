/**
 * SEGUIMIENTO DE COHORTE — TAS-P02 §3 (tablero del médico).
 *
 * Señales PARA REVISAR, no alertas al paciente ni ajustes automáticos:
 *  - tendencia de peso EMA del motor (la semana ruidosa no cuenta);
 *  - "ritmo rápido": >1 %/semana sostenido (🔴 Q9: 2 o 3 semanas; se usa 2, el más sensible);
 *  - "caída de fuerza": −10 % en 2 mediciones consecutivas del mismo ejercicio (🔴 Q9);
 *  - adherencia media (1–10) de las últimas 4 semanas — a quien no cumplió NO se le recorta;
 *  - check-in vencido según la frecuencia del plan firmado (+2 días de gracia).
 */
import { computeWeightTrend, type WeightTrend } from "./motor/engine/weight_trend";

export const RITMO_RAPIDO_PCT = 1;
export const RITMO_RAPIDO_SEMANAS = 2;
export const CAIDA_FUERZA_PCT = 10;
export const GRACIA_CHECKIN_DIAS = 2;

export type CheckinLite = {
  week_of: string;
  weight_kg: number | null;
  strength: { ejercicio: string; kg: number | null }[] | null;
  adherence_training: number | null;
  adherence_nutrition: number | null;
};

export type Fila = {
  tendencia: WeightTrend | null;
  ritmoRapido: boolean;
  caidaFuerza: string[];
  adherencia: number | null;
  ultimoCheckin: string | null;
  checkinVencido: boolean;
  senales: string[];
};

function semanas(desde: string, hasta: string): number {
  return Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / (7 * 86400000));
}

export function filaSeguimiento(checkins: CheckinLite[], cadaDias: number | null, ahora = new Date()): Fila {
  const ord = [...checkins].sort((a, b) => a.week_of.localeCompare(b.week_of));
  const senales: string[] = [];

  // Peso: puntos semanales para el motor.
  const conPeso = ord.filter((c) => c.weight_kg !== null && Number.isFinite(Number(c.weight_kg)));
  let tendencia: WeightTrend | null = null;
  let ritmoRapido = false;
  if (conPeso.length > 0) {
    const base = conPeso[0].week_of;
    tendencia = computeWeightTrend(conPeso.map((c) => ({ week: semanas(base, c.week_of) + 1, kg: Number(c.weight_kg) })));
    // Ritmo rápido sostenido: las últimas N variaciones semana a semana, todas > 1 %.
    const ult = conPeso.slice(-(RITMO_RAPIDO_SEMANAS + 1));
    if (ult.length === RITMO_RAPIDO_SEMANAS + 1) {
      ritmoRapido = ult.slice(1).every((c, i) => {
        const prev = Number(ult[i].weight_kg);
        const dw = semanas(ult[i].week_of, c.week_of) || 1;
        return ((prev - Number(c.weight_kg)) / prev) * 100 / dw > RITMO_RAPIDO_PCT;
      });
    }
    if (ritmoRapido) senales.push(`Pérdida >${RITMO_RAPIDO_PCT} %/semana ${RITMO_RAPIDO_SEMANAS} semanas seguidas: riesgo de perder músculo (revisar proteína, dosis y ritmo).`);
  }

  // Fuerza por ejercicio: caída ≥10 % en las 2 últimas mediciones consecutivas.
  const porEjercicio = new Map<string, number[]>();
  for (const c of ord) for (const f of c.strength ?? []) {
    if (!f.ejercicio || f.kg === null) continue;
    const k = f.ejercicio.trim().toLowerCase();
    porEjercicio.set(k, [...(porEjercicio.get(k) ?? []), Number(f.kg)]);
  }
  const caidaFuerza: string[] = [];
  for (const [ej, serie] of porEjercicio) {
    if (serie.length < 3) continue;
    const [a, b, c] = serie.slice(-3);
    if (b <= a * (1 - CAIDA_FUERZA_PCT / 100) && c <= a * (1 - CAIDA_FUERZA_PCT / 100)) caidaFuerza.push(ej);
  }
  if (caidaFuerza.length) senales.push(`Caída sostenida de fuerza (≥${CAIDA_FUERZA_PCT} %): ${caidaFuerza.join(", ")}.`);

  // Adherencia de las últimas 4 semanas (promedio de entrenamiento y nutrición).
  const ult4 = ord.slice(-4).flatMap((c) => [c.adherence_training, c.adherence_nutrition]).filter((v): v is number => typeof v === "number");
  const adherencia = ult4.length ? Math.round((ult4.reduce((s, v) => s + v, 0) / ult4.length) * 10) / 10 : null;

  const ultimo = ord.length ? ord[ord.length - 1].week_of : null;
  let checkinVencido = false;
  if (cadaDias) {
    if (!ultimo) checkinVencido = true;
    else checkinVencido = (ahora.getTime() - new Date(ultimo).getTime()) / 86400000 > cadaDias + GRACIA_CHECKIN_DIAS;
  }
  if (checkinVencido) senales.push("Check-in vencido.");
  if (tendencia?.hold_reason === "semana_ruidosa") senales.push("Semana ruidosa en la báscula: no se sugiere ajuste.");

  return { tendencia, ritmoRapido, caidaFuerza, adherencia, ultimoCheckin: ultimo, checkinVencido, senales };
}
