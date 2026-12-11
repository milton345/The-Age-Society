/** SEGUIMIENTO — señales para el médico; el motor sugiere, no decide. */
import { filaSeguimiento, type CheckinLite } from "../lib/seguimiento";
import { slaVencido } from "../lib/alarmas";
import { check, done, section } from "./_assert";

const ck = (week_of: string, kg: number | null, fuerza?: number, adh?: number): CheckinLite => ({
  week_of, weight_kg: kg, strength: fuerza === undefined ? [] : [{ ejercicio: "Sentadilla", kg: fuerza }],
  adherence_training: adh ?? null, adherence_nutrition: adh ?? null,
});

section("1. Ritmo rápido (>1 %/sem, 2 semanas)");
const rapido = filaSeguimiento([ck("2027-02-01", 100), ck("2027-02-08", 98.5), ck("2027-02-15", 97)], 7, new Date("2027-02-16"));
check("2 semanas >1 % → señal", rapido.ritmoRapido && rapido.senales.some((s) => /músculo/.test(s)));
const lento = filaSeguimiento([ck("2027-02-01", 100), ck("2027-02-08", 99.5), ck("2027-02-15", 99)], 7, new Date("2027-02-16"));
check("0,5 %/sem → sin señal", !lento.ritmoRapido);
const una = filaSeguimiento([ck("2027-02-01", 100), ck("2027-02-08", 99.6), ck("2027-02-15", 98)], 7, new Date("2027-02-16"));
check("una sola semana rápida → sin señal (sostenido)", !una.ritmoRapido);

section("2. Caída de fuerza");
const f = filaSeguimiento([ck("2027-02-01", 90, 100), ck("2027-02-15", 89, 88), ck("2027-03-01", 88, 87)], 14, new Date("2027-03-02"));
check("−12 % en 2 mediciones → señal", f.caidaFuerza.includes("sentadilla"));
const f2 = filaSeguimiento([ck("2027-02-01", 90, 100), ck("2027-02-15", 89, 88), ck("2027-03-01", 88, 99)], 14, new Date("2027-03-02"));
check("recupera → sin señal", f2.caidaFuerza.length === 0);

section("3. Check-in vencido y adherencia");
check("sin check-ins y plan semanal → vencido", filaSeguimiento([], 7).checkinVencido);
check("sin plan firmado → no se exige", !filaSeguimiento([], null).checkinVencido);
check("10 días después de un check-in semanal → vencido", filaSeguimiento([ck("2027-02-01", 90)], 7, new Date("2027-02-11")).checkinVencido);
check("8 días → dentro de la gracia", !filaSeguimiento([ck("2027-02-01", 90)], 7, new Date("2027-02-09")).checkinVencido);
check("adherencia promedio", filaSeguimiento([ck("2027-02-01", 90, undefined, 4), ck("2027-02-08", 90, undefined, 8)], 7).adherencia === 6);

section("4. La báscula ruidosa no ajusta (motor)");
const ruido = filaSeguimiento([ck("2027-02-01", 90), ck("2027-02-08", 89.8), ck("2027-02-15", 89.6), ck("2027-02-22", 91.2)], 7, new Date("2027-02-23"));
check("salto ≥1 kg → semana ruidosa visible", ruido.tendencia?.hold_reason === "semana_ruidosa" && ruido.senales.some((s) => /ruidosa/.test(s)), ruido.tendencia?.hold_reason);

section("5. SLA");
check("SLA vencido se detecta", slaVencido("2027-02-01T10:00:00Z", 4, null, new Date("2027-02-01T14:30:00Z")));

done();
