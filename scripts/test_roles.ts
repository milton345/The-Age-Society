/**
 * ROLES — quién entra a qué y quién firma.
 * No negociable: solo un médico con ReTHUS firma actos médicos.
 */
import { canReadClinicalRecord, canSignMedicalActs, canUseClinicalApp, homeFor, isRole, ROLES } from "../lib/roles";
import { check, done, section } from "./_assert";

section("1. Roles conocidos");
check("hay exactamente 4 roles", ROLES.length === 4);
check("isRole rechaza basura", !isRole("superuser") && !isRole(undefined) && !isRole(""));

section("2. Firma");
check("médico con ReTHUS firma", canSignMedicalActs("physician", "RETHUS-123"));
check("médico SIN ReTHUS no firma", !canSignMedicalActs("physician", null) && !canSignMedicalActs("physician", "  "));
for (const r of ["patient", "staff", "admin"] as const) {
  check(`${r} nunca firma, aunque traiga ReTHUS`, !canSignMedicalActs(r, "RETHUS-123"));
}

section("3. Historia clínica");
check("solo el médico lee la historia", canReadClinicalRecord("physician") && !canReadClinicalRecord("staff") && !canReadClinicalRecord("admin") && !canReadClinicalRecord("patient"));
check("paciente no entra a la app clínica", !canUseClinicalApp("patient"));
check("paciente aterriza en /m", homeFor("patient") === "/m");
check("médico aterriza en /md", homeFor("physician") === "/md");

done();
