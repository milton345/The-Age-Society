/**
 * PAGOS — sandbox obligatorio, firma correcta, avisos sin PHI.
 */
import { createHash } from "crypto";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { esLlaveSandbox, firmaIntegridad, urlCheckout, wompiSandboxConfig } from "../lib/pagos";
import { avisoSinPHI, mensajeAviso, RUTAS_AVISO, TEXTO_AVISO } from "../lib/notificaciones";
import { check, done, section } from "./_assert";

section("1. Solo sandbox");
check("pub_test_ es sandbox", esLlaveSandbox("pub_test_abc123"));
check("pub_prod_ NO es sandbox", !esLlaveSandbox("pub_prod_abc123"));
const prod = wompiSandboxConfig({ NEXT_PUBLIC_WOMPI_PUBLIC_KEY: "pub_prod_x1", WOMPI_INTEGRITY_SECRET: "s" });
check("config con llave de producción → error", "error" in prod);
const prodSecret = wompiSandboxConfig({ NEXT_PUBLIC_WOMPI_PUBLIC_KEY: "pub_test_x1", WOMPI_INTEGRITY_SECRET: "prod_integrity_x" });
check("secreto de integridad de producción → error", "error" in prodSecret);
check("sin config → error (no se inventa)", "error" in wompiSandboxConfig({}));
const ok = wompiSandboxConfig({ NEXT_PUBLIC_WOMPI_PUBLIC_KEY: "pub_test_x1", WOMPI_INTEGRITY_SECRET: "test_integrity_s" });
check("sandbox válido → config", !("error" in ok));

section("2. Firma de integridad = SHA256(ref+monto+moneda+secreto)");
const esperado = createHash("sha256").update("TAS-1" + "5000000" + "COP" + "sec").digest("hex");
check("firma coincide con la fórmula de Wompi", firmaIntegridad("TAS-1", 5000000, "COP", "sec") === esperado);
if (!("error" in ok)) {
  const u = new URL(urlCheckout(ok, { reference: "TAS-1", amountInCents: 5000000, currency: "COP", redirectUrl: "http://localhost:3000/m/citas" }));
  check("checkout apunta a checkout.wompi.co", u.host === "checkout.wompi.co");
  check("checkout lleva monto en centavos", u.searchParams.get("amount-in-cents") === "5000000");
  check("checkout lleva la firma", (u.searchParams.get("signature:integrity") ?? "").length === 64);
}

section("3. Avisos externos sin PHI");
check("texto fijo", TEXTO_AVISO === "Tienes una actualización en The Age Society.");
for (const r of RUTAS_AVISO) check(`ruta ${r} sin ids`, /^\/m(\/[a-z-]+)?$/.test(r));
check("aviso válido pasa", avisoSinPHI(mensajeAviso("https://app.test", "/m/resultados"), "https://app.test"));
check("aviso con dato clínico NO pasa", !avisoSinPHI("Tu HbA1c salió 6,1 %. https://app.test/m", "https://app.test"));
check("aviso con id NO pasa", !avisoSinPHI(`${TEXTO_AVISO} https://app.test/m/citas/123`, "https://app.test"));
const sql = readdirSync(join(__dirname, "..", "..", "supabase", "migrations")).map((f) => readFileSync(join(__dirname, "..", "..", "supabase", "migrations", f), "utf8")).join("\n");
check("la base impone el mismo texto (CHECK en notifications_outbox)", sql.includes(`check (body = '${TEXTO_AVISO}')`));

done();
