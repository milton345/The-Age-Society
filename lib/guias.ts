/**
 * Guías y protocolos educativos del Dr. Lara (doctormiltonlara.com) — catálogo de TÍTULOS.
 * Fuente: docs/revision_motor_y_plan.md §1.4. No se inventan enlaces: el médico asigna la
 * guía en el plan y el equipo la entrega. Cuando exista la URL definitiva, se agrega aquí.
 */
export const GUIAS = [
  { id: "metabolismo", titulo: "Protocolo: metabolismo" },
  { id: "sueno", titulo: "Protocolo: sueño" },
  { id: "creatina", titulo: "Protocolo: creatina" },
  { id: "cafeina", titulo: "Protocolo: cafeína" },
  { id: "proteina", titulo: "Protocolo: proteína" },
  { id: "capacidad_aerobica", titulo: "Protocolo: capacidad aeróbica" },
  { id: "examenes_40", titulo: "Guía: los 8 exámenes antes de los 40" },
  { id: "glp1_comer_entrenar", titulo: "Guía: GLP-1, qué comer y cómo entrenar" },
  { id: "glp1_pacientes", titulo: "Protocolo GLP-1 para pacientes v1" },
  { id: "prediabetes", titulo: "Guía: prediabetes" },
  { id: "presion_alta", titulo: "Guía: presión alta" },
  { id: "higado_graso", titulo: "Guía: hígado graso" },
  { id: "testosterona", titulo: "Guía: testosterona" },
  { id: "hormonas_40", titulo: "Guía: hormonas de la mujer a los 40" },
  { id: "menopausia", titulo: "Guía: menopausia" },
] as const;
export const GUIA = new Map(GUIAS.map((g) => [g.id as string, g.titulo as string]));
