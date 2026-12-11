/**
 * CONSENTIMIENTOS VERSIONADOS.
 *
 * 🔴 REQUIERE VALIDACIÓN EXTERNA (abogado sanitario): Ley 1581/2012 y Decreto 1377/2013
 * (datos sensibles), habilitación de la modalidad de telemedicina en REPS y su
 * consentimiento específico, y la figura del prestador. Estos textos son BORRADORES de
 * trabajo para staging; no se usan con pacientes reales.
 *
 * Regla: cambiar una coma del texto cambia su hash. Si cambias un texto, sube la versión
 * y crea una migración que inserte la versión nueva en `consent_documents` (y desactive la
 * anterior). `scripts/test_consentimientos.ts` falla si el hash de aquí no coincide con
 * el de las migraciones.
 */
import { createHash } from "crypto";

export type ConsentKind = "datos_sensibles" | "telemedicina";

export type ConsentDoc = { kind: ConsentKind; version: string; title: string; text: string };

export const CONSENTIMIENTOS: Record<ConsentKind, ConsentDoc> = {
  datos_sensibles: {
    kind: "datos_sensibles",
    version: "2026-12-v0.1",
    title: "Autorización para el tratamiento de datos personales sensibles",
    text: [
      "Autorizo a The Age Society a recolectar, almacenar y usar mis datos personales, incluidos datos sensibles relativos a mi salud, con la finalidad exclusiva de prestarme atención médica, hacer seguimiento de mi plan y cumplir obligaciones legales de la historia clínica.",
      "Entiendo que no estoy obligado(a) a autorizar el tratamiento de datos sensibles, y que sin esta autorización no es posible prestarme el servicio médico.",
      "Mis datos clínicos no se envían por WhatsApp ni por correo: esos canales solo me avisan que tengo una actualización y me llevan a la aplicación.",
      "Puedo conocer, actualizar, rectificar y solicitar la supresión de mis datos, y revocar esta autorización cuando la ley lo permita, escribiendo a los canales de atención de The Age Society.",
      "Borrador sujeto a validación jurídica (Ley 1581 de 2012).",
    ].join("\n\n"),
  },
  telemedicina: {
    kind: "telemedicina",
    version: "2026-12-v0.1",
    title: "Consentimiento informado para atención por telemedicina",
    text: [
      "Acepto recibir atención médica por telemedicina (videoconsulta) con un médico de The Age Society.",
      "Entiendo que el examen físico por video es limitado, que el médico dejará constancia de ese límite y que podrá indicarme una valoración presencial cuando sea necesaria.",
      "Entiendo que la aplicación no atiende urgencias. Ante una urgencia debo llamar a la línea 123 o acudir al servicio de urgencias más cercano.",
      "Los cálculos que muestra la aplicación son apoyo para mi médico. Ninguna fórmula, orden, plan o lectura de resultados me llega sin la firma de un médico.",
      "Borrador sujeto a validación jurídica (habilitación de telemedicina en REPS).",
    ].join("\n\n"),
  },
};

export function consentHash(doc: ConsentDoc): string {
  return createHash("sha256").update(`${doc.kind}|${doc.version}|${doc.title}|${doc.text}`).digest("hex");
}

export const CONSENT_KINDS: ConsentKind[] = ["datos_sensibles", "telemedicina"];
