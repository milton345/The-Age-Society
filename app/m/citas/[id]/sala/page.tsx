import { EntrarSala } from "@/components/EntrarSala";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SalaPaciente({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireRole(["patient"]);
  const { id } = await params;
  return <EntrarSala citaId={id} s={s} volver="/m/citas" />;
}
