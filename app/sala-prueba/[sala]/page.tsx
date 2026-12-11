import { Estrella } from "@/components/Estrella";
import { getSesion } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Sala del proveedor de PRUEBA: no hay video. Solo valida el flujo en staging. */
export default async function SalaPrueba({ params, searchParams }: { params: Promise<{ sala: string }>; searchParams: Promise<{ rol?: string }> }) {
  if (!(await getSesion())) redirect("/entrar");
  const { sala } = await params;
  const { rol } = await searchParams;
  return (
    <main style={{ minHeight: "100vh", background: "var(--tas-black)", color: "var(--tas-white)", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ textAlign: "center", maxWidth: 520 }}>
        <Estrella size={56} color="var(--tas-red)" />
        <p className="mono" style={{ color: "var(--tas-lab-grey)", marginTop: 24 }}>Sala de prueba · {sala} · {rol === "medico" ? "médico" : "paciente"}</p>
        <h1 style={{ fontWeight: 300, fontSize: 36 }}>Videoconsulta (proveedor de prueba)</h1>
        <p style={{ color: "var(--tas-lab-grey)" }}>
          Aquí irá la sala embebida del proveedor elegido (con DPA y datos en la región). Este proveedor no transmite video ni audio.
        </p>
        <a className="btn" style={{ borderColor: "var(--tas-white)", marginTop: 16 }} href={rol === "medico" ? "/md" : "/m/citas"}>Salir de la sala</a>
      </div>
    </main>
  );
}
