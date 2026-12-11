/**
 * GATE CLÍNICO TAS — se extiende, jamás se debilita.
 */
import { gateBanner, isProtocolApproved, pendingProtocols, PROTOCOL_APPROVAL, type ProtocolId } from "../lib/clinical_approval";
import { CLINICAL_APPROVAL } from "../lib/motor/clinical_approval";
import { VERSION_PLANTILLA } from "../lib/protocolos";
import { check, done, section } from "./_assert";

const IDS: ProtocolId[] = ["TAS-P01", "TAS-P02", "TAS-P03", "TAS-P04"];

section("1. Los 4 protocolos están registrados en el gate");
for (const id of IDS) check(`${id} registrado con versión`, !!PROTOCOL_APPROVAL[id] && PROTOCOL_APPROVAL[id].version.length > 0);

section("2. Una firma es auditable o no es firma");
for (const id of IDS) {
  const r = PROTOCOL_APPROVAL[id];
  if (r.approved) {
    check(`${id} firmado tiene firmante y fecha`, !!r.approvedBy && !!r.approvedAt);
  } else {
    check(`${id} sin firma no inventa firmante`, r.approvedBy === null && r.approvedAt === null);
  }
}
for (const [k, r] of Object.entries(CLINICAL_APPROVAL)) {
  if (r.approved) check(`motor/${k} firmado tiene firmante y fecha`, !!r.approvedBy && !!r.approvedAt);
}

section("2b. Plantilla estructurada = versión registrada en el gate");
for (const id of IDS) {
  check(`${id}: plantilla v${VERSION_PLANTILLA[id]} = gate v${PROTOCOL_APPROVAL[id].version}`, VERSION_PLANTILLA[id] === PROTOCOL_APPROVAL[id].version);
}

section("3. Mientras haya borradores, la app lo dice");
const pend = pendingProtocols();
check("pendingProtocols coincide con isProtocolApproved", pend.every((p) => !isProtocolApproved(p)));
if (pend.length > 0) check("gateBanner avisa", typeof gateBanner() === "string" && gateBanner()!.includes("Borradores"));

done();
