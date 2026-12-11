import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fecha } from "@/lib/fechas";

export const dynamic = "force-dynamic";
const MAX = 10 * 1024 * 1024;

async function subir(fd: FormData) {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  const f = fd.get("archivo");
  if (!(f instanceof File) || f.size === 0) redirect("/m/documentos?error=" + encodeURIComponent("Elige un archivo"));
  if (f.type !== "application/pdf" || f.size > MAX) redirect("/m/documentos?error=" + encodeURIComponent("Solo PDF de hasta 10 MB"));
  const path = `${s.userId}/${crypto.randomUUID()}.pdf`;
  const up = await sb.storage.from("documentos").upload(path, f, { contentType: "application/pdf", upsert: false });
  if (up.error) redirect("/m/documentos?error=" + encodeURIComponent("No se pudo subir"));
  const nombre = f.name.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 120) || "examen.pdf";
  const { error } = await sb.from("documents").insert({ patient_id: s.userId, storage_path: path, filename: nombre, kind: "laboratorio_pdf" });
  if (error) redirect("/m/documentos?error=" + encodeURIComponent("No se pudo registrar"));
  redirect("/m/documentos?ok=1");
}

export default async function Documentos({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: docs } = sb ? await sb.from("documents").select("id, filename, created_at").eq("patient_id", s.userId).order("created_at", { ascending: false }) : { data: [] };
  return (
    <section className="stack">
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Documentos</h1>
      <p className="muted">Sube tus exámenes previos en PDF. Los ve tu médico; nadie más.</p>
      {sp.error && <p role="alert"><strong>No se pudo:</strong> {sp.error}</p>}
      {sp.ok && <p role="status">Documento recibido.</p>}
      <form action={subir} className="card">
        <label htmlFor="archivo">PDF de laboratorio</label>
        <input id="archivo" name="archivo" type="file" accept="application/pdf" required />
        <button className="btn btn-dark" type="submit" style={{ marginTop: 12 }}>Subir</button>
      </form>
      <table className="dense">
        <thead><tr><th>Archivo</th><th>Fecha</th></tr></thead>
        <tbody>
          {(docs ?? []).map((d) => <tr key={d.id}><td>{d.filename}</td><td>{fecha(d.created_at)}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}
