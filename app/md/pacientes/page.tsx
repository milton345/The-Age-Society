import Link from "next/link";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Pacientes() {
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const { data: equipo } = await sb.from("care_team").select("patient_id").eq("physician_id", s.userId);
  const ids = (equipo ?? []).map((e) => e.patient_id);
  const { data: pacientes } = ids.length ? await sb.from("profiles").select("id, full_name, birth_date").in("id", ids).order("full_name") : { data: [] };
  return (
    <section className="stack">
      <h1 style={{ fontSize: 22 }}>Mis pacientes</h1>
      <table className="dense">
        <thead><tr><th>Nombre</th><th>Nacimiento</th><th></th></tr></thead>
        <tbody>
          {(pacientes ?? []).map((p) => (
            <tr key={p.id}><td>{p.full_name ?? "—"}</td><td>{p.birth_date ?? "—"}</td><td><Link href={`/md/pacientes/${p.id}`}>Ficha →</Link></td></tr>
          ))}
          {(pacientes ?? []).length === 0 && <tr><td colSpan={3} className="muted">Aún no hay pacientes asignados.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
