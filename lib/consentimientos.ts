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

export type ConsentKind = "datos_sensibles" | "telemedicina" | "whatsapp_seguimiento";

export type ConsentDoc = { kind: ConsentKind; version: string; title: string; text: string };

export const CONSENTIMIENTOS: Record<ConsentKind, ConsentDoc> = {
  datos_sensibles: {
    kind: "datos_sensibles",
    version: "2026-12-v0.2",
    title: "Autorización para el tratamiento de datos personales sensibles",
    text: [
      "Autorizo a The Age Society a recolectar, almacenar y usar mis datos personales, incluidos datos sensibles relativos a mi salud, con la finalidad exclusiva de prestarme atención médica, hacer seguimiento de mi plan y cumplir obligaciones legales de la historia clínica.",
      "Entiendo que no estoy obligado(a) a autorizar el tratamiento de datos sensibles, y que sin esta autorización no es posible prestarme el servicio médico.",
      "Mis exámenes, resultados, fórmulas e historia clínica no se envían por WhatsApp ni por correo: viven en la aplicación, y esos canales solo me avisan que tengo una actualización.",
      "Solo si lo autorizo por separado, mi plan de nutrición y de entrenamiento y su seguimiento van al grupo de WhatsApp de mi plan.",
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
  whatsapp_seguimiento: {
    kind: "whatsapp_seguimiento",
    version: "2026-12-v0.1",
    title: "Autorización para el seguimiento de mi plan por WhatsApp",
    text: [
      "Autorizo a The Age Society a enviarme por WhatsApp, en un grupo con mi entrenador y mi médico, el PDF de mi plan de nutrición y el de mi plan de entrenamiento, los cuestionarios semanales de seguimiento y los mensajes del equipo sobre ese plan.",
      "Entiendo que WhatsApp es un servicio de un tercero (Meta) y que lo que se envía por ahí queda también en los teléfonos de quienes están en el grupo.",
      "Por WhatsApp nunca se envían mis exámenes, resultados, fórmulas, órdenes ni notas de consulta: eso queda solo en la aplicación. WhatsApp no es un canal de consulta médica ni de urgencias; ante una urgencia debo llamar a la línea 123.",
      "Esta autorización es voluntaria: puedo no darla y recibir mi plan solo en la aplicación. Puedo revocarla en cualquier momento desde la aplicación; al hacerlo se cancela lo que esté pendiente de envío y salgo del grupo.",
      "Borrador sujeto a validación jurídica (Ley 1581 de 2012).",
    ].join("\n\n"),
  },
};

export function consentHash(doc: ConsentDoc): string {
  return createHash("sha256").update(`${doc.kind}|${doc.version}|${doc.title}|${doc.text}`).digest("hex");
}

/** Obligatorias: sin ellas no hay preconsulta, cita ni check-in. */
export const CONSENT_KINDS: ConsentKind[] = ["datos_sensibles", "telemedicina"];

/** Opcionales y revocables: se aceptan aparte y no bloquean la atención. */
export const CONSENT_KINDS_OPCIONALES: ConsentKind[] = ["whatsapp_seguimiento"];
