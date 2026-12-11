/** VIDEOCONSULTA — interfaz, proveedor de prueba y reglas de entrada. */
import { proveedorVideo, puedeEntrar, type CitaParaSala } from "../lib/video";
import { check, done, section } from "./_assert";

const cita: CitaParaSala = {
  id: "11111111-2222-3333-4444-555555555555", patient_id: "pac", physician_id: "med",
  modality: "telemedicina", status: "confirmada",
  starts_at: "2027-02-10T15:00:00Z", ends_at: "2027-02-10T15:40:00Z",
};
const durante = new Date("2027-02-10T15:05:00Z");

async function main() {
  section("1. Quién y cuándo entra");
  check("paciente entra durante la cita", puedeEntrar(cita, "pac", durante).ok);
  const m = puedeEntrar(cita, "med", durante);
  check("médico entra con rol médico", m.ok && m.rol === "medico");
  check("un tercero NO entra", !puedeEntrar(cita, "otro", durante).ok);
  check("pendiente de pago NO entra", !puedeEntrar({ ...cita, status: "pendiente_pago" }, "pac", durante).ok);
  check("presencial no tiene sala", !puedeEntrar({ ...cita, modality: "presencial" }, "pac", durante).ok);
  check("abre 15 min antes", puedeEntrar(cita, "pac", new Date("2027-02-10T14:46:00Z")).ok && !puedeEntrar(cita, "pac", new Date("2027-02-10T14:40:00Z")).ok);
  check("cierra 30 min después", !puedeEntrar(cita, "pac", new Date("2027-02-10T16:20:00Z")).ok);

  section("2. Proveedor");
  const p = proveedorVideo("prueba");
  const s1 = await p.crearSala({ id: cita.id, termina: cita.ends_at });
  const s2 = await p.crearSala({ id: cita.id, termina: cita.ends_at });
  check("sala idempotente por cita", s1.salaId === s2.salaId);
  check("la URL no expone el id de la cita", !s1.url.includes(cita.id));
  let fallo = false;
  try { proveedorVideo("zoom-sin-dpa"); } catch { fallo = true; }
  check("proveedor desconocido: falla cerrado", fallo);
  done();
}
main();
