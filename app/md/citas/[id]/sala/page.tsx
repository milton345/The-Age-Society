import { EntrarSala } from "@/components/EntrarSala";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SalaMedico({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireRole(["physician"]);
  const { id } = await params;
  return <EntrarSala citaId={id} s={s} volver="/md" />;
}
