/**
 * CONSENTIMIENTOS — el texto que el paciente acepta es exactamente el que la base exige.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { CONSENT_KINDS, CONSENT_KINDS_OPCIONALES, CONSENTIMIENTOS, consentHash } from "../lib/consentimientos";
import { check, done, section } from "./_assert";

const dir = join(__dirname, "..", "..", "supabase", "migrations");
const sql = readdirSync(dir).sort().map((f) => readFileSync(join(dir, f), "utf8")).join("\n");

section("1. Cada versión vigente está registrada en una migración con su hash");
for (const k of CONSENT_KINDS) {
  const d = CONSENTIMIENTOS[k];
  const viejo = `('${d.kind}', '${d.version}', '${consentHash(d)}')`;
  const nuevo = `('${d.kind}', '${d.version}', '${consentHash(d)}', true)`;
  check(`${k} ${d.version} registrado con el hash del texto actual`, sql.includes(viejo) || sql.includes(nuevo), nuevo);
}
for (const k of CONSENT_KINDS_OPCIONALES) {
  const d = CONSENTIMIENTOS[k];
  const tuple = `('${d.kind}', '${d.version}', '${consentHash(d)}', false)`;
  check(`${k} ${d.version} registrado como OPCIONAL con el hash del texto actual`, sql.includes(tuple), tuple);
}
check("las opcionales no se cuelan entre las obligatorias", CONSENT_KINDS_OPCIONALES.every((k) => !CONSENT_KINDS.includes(k)));

section("2. Contenido mínimo");
check("datos sensibles: menciona que WhatsApp/correo no llevan datos clínicos", /WhatsApp/.test(CONSENTIMIENTOS.datos_sensibles.text));
check("telemedicina: deja constancia del límite del examen", /límite/.test(CONSENTIMIENTOS.telemedicina.text));
check("telemedicina: la app no atiende urgencias (123)", /123/.test(CONSENTIMIENTOS.telemedicina.text));
check("telemedicina: nada llega sin firma de un médico", /firma de un médico/.test(CONSENTIMIENTOS.telemedicina.text));
const wa = CONSENTIMIENTOS.whatsapp_seguimiento.text;
check("datos sensibles: exámenes, fórmulas e historia nunca por WhatsApp", /exámenes.*fórmulas.*historia clínica no se envían por WhatsApp/s.test(CONSENTIMIENTOS.datos_sensibles.text));
check("WhatsApp: dice qué se envía (los dos planes)", /nutrición/.test(wa) && /entrenamiento/.test(wa));
check("WhatsApp: dice que nunca van exámenes ni fórmulas", /nunca se envían mis exámenes/.test(wa) && /fórmulas/.test(wa));
check("WhatsApp: dice que Meta es un tercero", /Meta/.test(wa));
check("WhatsApp: es voluntaria y revocable", /voluntaria/.test(wa) && /revocarla/.test(wa));
check("WhatsApp: no es canal de urgencias (123)", /123/.test(wa));
for (const k of [...CONSENT_KINDS, ...CONSENT_KINDS_OPCIONALES]) check(`${k} marcado como borrador jurídico`, /validación jurídica/.test(CONSENTIMIENTOS[k].text));

done();
