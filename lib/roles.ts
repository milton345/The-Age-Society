/**
 * Roles de la app. Puro (sin Supabase) para poder probarlo.
 *  - patient:   el miembro. Ve SOLO lo suyo, y solo lo firmado.
 *  - physician: médico con ReTHUS. Ve a SUS pacientes. Único rol que firma actos.
 *  - staff:     agenda y pagos. No lee historias clínicas.
 *  - admin:     configuración y auditoría (access_logs). No firma actos médicos.
 *  - trainer:   entrenador del plan de acompañamiento. Ve el nombre de SUS pacientes, los
 *               PDF de su plan firmado y su grupo de WhatsApp. No lee historia, exámenes
 *               ni fórmulas, no firma y no entra a la app clínica.
 */
export const ROLES = ["patient", "physician", "staff", "admin", "trainer"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(x: unknown): x is Role {
  return typeof x === "string" && (ROLES as readonly string[]).includes(x);
}

/** Zona de la app a la que entra cada rol. */
export function homeFor(role: Role): string {
  switch (role) {
    case "patient":
      return "/m";
    case "physician":
      return "/md";
    case "staff":
    case "admin":
      return "/md/agenda";
    case "trainer":
      return "/e";
  }
}

/** ¿Puede este rol entrar a la app del médico? */
export function canUseClinicalApp(role: Role): boolean {
  return role === "physician" || role === "staff" || role === "admin";
}

/** Solo un médico firma. Ni staff ni admin, por más permisos que tengan. */
export function canSignMedicalActs(role: Role, rethus: string | null | undefined): boolean {
  return role === "physician" && typeof rethus === "string" && rethus.trim().length > 0;
}

/** ¿Puede leer la historia clínica (notas, laboratorios)? */
export function canReadClinicalRecord(role: Role): boolean {
  return role === "physician";
}
