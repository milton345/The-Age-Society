import { requireRole } from "@/lib/session";

export default async function MedicoHoy() {
  const s = await requireRole(["physician", "staff", "admin"]);
  return (
    <section>
      <h1 style={{ fontSize: 22 }}>Hoy</h1>
      <p className="muted">Sesión de {s.role}.</p>
    </section>
  );
}
