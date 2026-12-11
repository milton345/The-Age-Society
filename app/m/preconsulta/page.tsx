import { redirect } from "next/navigation";
import { Cuestionario } from "@/components/Cuestionario";
import { FLUJO_PRECONSULTA, PRECONSULTA_VERSION, faltantes, type RespuestasPorModulo } from "@/lib/preconsulta";
import { pruneHiddenAnswers } from "@/lib/motor/questionnaires/types";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function enviar(fd: FormData) {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  let raw: RespuestasPorModulo;
  try {
    raw = JSON.parse(String(fd.get("respuestas") ?? "{}"));
  } catch {
    redirect("/m/preconsulta?error=formato");
  }
  // El servidor valida de nuevo: lo que llega del navegador no se cree.
  const limpio: RespuestasPorModulo = {};
  for (const paso of FLUJO_PRECONSULTA) {
    const ans = pruneHiddenAnswers(paso.questionnaire, raw[paso.key] ?? {});
    if (faltantes(paso.questionnaire, ans).length > 0) redirect(`/m/preconsulta?error=incompleta`);
    limpio[paso.key] = ans;
  }
  const { error } = await sb.from("intakes").insert({ patient_id: s.userId, flow_version: PRECONSULTA_VERSION, answers: limpio });
  if (error) redirect("/m/consentimientos");
  redirect("/m?ok=preconsulta");
}

export default async function Preconsulta({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireRole(["patient"]);
  const sp = await searchParams;
  return (
    <section>
      <p className="mono muted">Paso 2 · Preconsulta</p>
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Antes de tu consulta</h1>
      <p className="muted">Unos 15 minutos. Lo lee tu médico antes de verte. No es un diagnóstico.</p>
      {sp.error && <p role="alert"><strong>Revisa:</strong> {sp.error === "incompleta" ? "faltan respuestas obligatorias." : "no pudimos leer el formulario."}</p>}
      <Cuestionario
        // Solo datos serializables al navegador (sin deriveFlags: eso corre en el servidor).
        pasos={FLUJO_PRECONSULTA.map((p) => ({
          key: p.key,
          questionnaire: { key: p.questionnaire.key, version: p.questionnaire.version, title: p.questionnaire.title, clinicalApproval: p.questionnaire.clinicalApproval, questions: p.questionnaire.questions },
        }))}
        accion={enviar}
      />
    </section>
  );
}
