import { requireRole } from "@/lib/session";

export default async function MiembroInicio() {
  const s = await requireRole(["patient"]);
  return (
    <section>
      <p className="mono muted">Bienvenida</p>
      <h1 style={{ fontSize: 44, fontWeight: 400 }}>Hola{s.fullName ? `, ${s.fullName.split(" ")[0]}` : ""}.</h1>
      <p className="muted">Tu espacio en The Age Society.</p>
    </section>
  );
}
