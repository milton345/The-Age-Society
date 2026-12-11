/** PANEL DEL MOTOR — propone, no decide; con GLP-1 nunca hay déficit apilado. */
import { panelMotor } from "../lib/panel_motor";
import { check, done, section } from "./_assert";

const base = { age: 45, sex: "f", height_cm: 165, weight_kg: 95, goal: "fat_loss", steps: "5-8k", days_per_week: "3", experience: "beginner", conditions: ["none"], glp1_history: "never", hypoglycemia: "never" };

section("1. Metas");
const p = panelMotor(base);
check("calcula metas con datos completos", p.metas !== null && p.metas.target_kcal > 0);
check("IMC", p.imc !== null && p.imc > 34 && p.imc < 35.2, p.imc);
check("con IMC ≥30, proteína sobre peso ajustado", p.metas?.protein_basis_method === "peso_ajustado", p.metas?.protein_basis_method);
check("medidas de la consulta mandan sobre el autorreporte", panelMotor(base, { peso_kg: 90 }).entrada.peso === 90);

section("2. GLP-1: sin déficit apilado");
const g = panelMotor({ ...base, glp1_history: "current" });
check("GLP-1 actual → déficit suprimido", g.metas?.glp1_deficit_suppressed === true && g.metas?.deficit_pct === 0, g.metas?.deficit_pct);
check("GLP-1 actual → fuerza obligatoria", g.glp1.resistance_training_mandatory === true);

section("3. Lo desconocido no se inventa");
const sinPeso = panelMotor({ ...base, weight_kg: "" });
check("sin peso → sin metas y con aviso", sinPeso.metas === null && sinPeso.avisos.some((a) => /no calcula/.test(a)));

section("4. Estado de firma visible");
check("avisa que el motor nutricional está sin firma (si lo está)", p.firmas.nutrition_engine || p.avisos.some((a) => /sin firma/.test(a)));

section("5. El panel no prescribe");
const texto = JSON.stringify([p, g]);
check("ningún texto del panel nombra dosis en mg", !/\b\d+(,\d+)?\s?mg\b/i.test(texto));
check("ningún texto del panel recomienda iniciar un fármaco", !/(inicia|empieza|recomendamos)\s+(semaglutida|tirzepatida|liraglutida|ozempic|mounjaro|wegovy)/i.test(texto));

done();
