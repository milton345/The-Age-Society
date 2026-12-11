/**
 * CONSENTIMIENTOS — el texto que el paciente acepta es exactamente el que la base exige.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { CONSENT_KINDS, CONSENTIMIENTOS, consentHash } from "../lib/consentimientos";
import { check, done, section } from "./_assert";

const dir = join(__dirname, "..", "..", "supabase", "migrations");
const sql = readdirSync(dir).sort().map((f) => readFileSync(join(dir, f), "utf8")).join("\n");

section("1. Cada versión vigente está registrada en una migración con su hash");
for (const k of CONSENT_KINDS) {
  const d = CONSENTIMIENTOS[k];
  const tuple = `('${d.kind}', '${d.version}', '${consentHash(d)}')`;
  check(`${k} ${d.version} registrado con el hash del texto actual`, sql.includes(tuple), tuple);
}

section("2. Contenido mínimo");
check("datos sensibles: menciona que WhatsApp/correo no llevan datos clínicos", /WhatsApp/.test(CONSENTIMIENTOS.datos_sensibles.text));
check("telemedicina: deja constancia del límite del examen", /límite/.test(CONSENTIMIENTOS.telemedicina.text));
check("telemedicina: la app no atiende urgencias (123)", /123/.test(CONSENTIMIENTOS.telemedicina.text));
check("telemedicina: nada llega sin firma de un médico", /firma de un médico/.test(CONSENTIMIENTOS.telemedicina.text));
for (const k of CONSENT_KINDS) check(`${k} marcado como borrador jurídico`, /validación jurídica/.test(CONSENTIMIENTOS[k].text));

done();
