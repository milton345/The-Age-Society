/**
 * CANAL DE WHATSAPP (entrega 2) — despacho, adaptador de Meta y webhook de entrada.
 * Sin red: el canal real se prueba con un fetch falso; nada sale a Meta.
 */
import { createHmac } from "crypto";
import { canalWhatsApp, normalizarNumero } from "../lib/whatsapp";
import { CanalMeta, cuerpoMensaje } from "../lib/whatsapp/meta";
import { CanalPrueba } from "../lib/whatsapp/prueba";
import { despachar, type Pendiente, type Repositorio } from "../lib/whatsapp/despacho";
import { firmaValida, leerMensajes, respuestaVerificacion } from "../lib/whatsapp/entrada";
import type { Destino } from "../lib/whatsapp/tipos";
import { RE_TEMA_CLINICO } from "../lib/whatsapp_seguimiento";
import { check, done, section } from "./_assert";

async function main() {
  section("1. Elegir el canal falla cerrado");
  check("por defecto: prueba", canalWhatsApp({}).nombre === "prueba");
  let error = "";
  try { canalWhatsApp({ WHATSAPP_PROVIDER: "twilio" }); } catch (e) { error = (e as Error).message; }
  check("un canal desconocido no cae en otro", /no habilitado/.test(error));
  error = "";
  try { canalWhatsApp({ WHATSAPP_PROVIDER: "meta", WHATSAPP_TOKEN: "x" }); } catch (e) { error = (e as Error).message; }
  check("meta sin llaves completas: no arranca", /sin configurar/.test(error));
  check("meta con llaves: arranca", canalWhatsApp({ WHATSAPP_PROVIDER: "meta", WHATSAPP_TOKEN: "t", WHATSAPP_PHONE_NUMBER_ID: "123", WHATSAPP_GRAPH_VERSION: "v21.0" }).nombre === "meta");

  section("2. Números");
  check("celular colombiano sin indicativo", normalizarNumero("300 123 4567") === "573001234567");
  check("con +57 y guiones", normalizarNumero("+57 300-123-4567") === "573001234567");
  check("basura: null", normalizarNumero("123") === null && normalizarNumero(null) === null);

  section("3. Adaptador de Meta (sin red)");
  const grupo: Destino = { tipo: "grupo", grupoId: "G1" };
  const cDoc = cuerpoMensaje(grupo, { tipo: "documento", url: "https://x/firmado", nombreArchivo: "Nutricion_semana_2.pdf", leyenda: "Tu plan" });
  check("documento a grupo: recipient_type group", (cDoc as { recipient_type: string }).recipient_type === "group" && (cDoc as { to: string }).to === "G1");
  check("documento por enlace con nombre y leyenda", JSON.stringify(cDoc).includes('"document":{"link":"https://x/firmado","filename":"Nutricion_semana_2.pdf","caption":"Tu plan"}'));
  const cTxt = cuerpoMensaje({ tipo: "numero", numero: "573001234567" }, { tipo: "texto", texto: "Hola" });
  check("texto 1:1 sin vista previa de enlaces", JSON.stringify(cTxt).includes('"recipient_type":"individual"') && JSON.stringify(cTxt).includes('"preview_url":false'));
  const llamadas: { url: string; headers: Record<string, string>; body: string }[] = [];
  const meta = new CanalMeta({ token: "TOKEN", phoneNumberId: "999", version: "v21.0" }, async (url, init) => {
    llamadas.push({ url, headers: init.headers, body: init.body });
    return { ok: true, status: 200, json: async () => ({ messages: [{ id: "wamid.1" }] }) };
  });
  const r1 = await meta.enviarTexto(grupo, "Hola grupo");
  check("Meta OK devuelve el id del mensaje", "idMensaje" in r1 && r1.idMensaje === "wamid.1");
  check("va al endpoint del número, con el token en la cabecera (no en la URL)", llamadas[0].url === "https://graph.facebook.com/v21.0/999/messages" && llamadas[0].headers.Authorization === "Bearer TOKEN" && !llamadas[0].url.includes("TOKEN"));
  const metaMal = new CanalMeta({ token: "T", phoneNumberId: "9", version: "v21.0" }, async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "bad" } }) }));
  const r2 = await metaMal.enviarTexto(grupo, "x");
  check("Meta con error: no se marca como enviado", "error" in r2 && /400/.test(r2.error));
  const metaCaido = new CanalMeta({ token: "T", phoneNumberId: "9", version: "v21.0" }, async () => { throw new Error("timeout"); });
  const r3 = await metaCaido.enviarTexto(grupo, "x");
  check("red caída: error, no excepción", "error" in r3 && /timeout/.test(r3.error));

  section("4. Despacho");
  const marcas: Record<string, string> = {};
  const pendientes: Pendiente[] = [
    { id: "a", patient_id: "p1", kind: "plan_nutricion_pdf", plan_document_id: "d1", body: null },
    { id: "b", patient_id: "p1", kind: "mensaje_entrenador", plan_document_id: null, body: "¡Buena semana!" },
    { id: "c", patient_id: "p-sin-destino", kind: "cuestionario", plan_document_id: null, body: "¿Cómo te fue?" },
    { id: "d", patient_id: "p1", kind: "plan_ejercicio_pdf", plan_document_id: "no-existe", body: null },
    { id: "e", patient_id: "p-revoco", kind: "mensaje_entrenador", plan_document_id: null, body: "Hola" },
  ];
  const repo: Repositorio = {
    pendientes: async (lim) => pendientes.slice(0, lim),
    destino: async (pid) => (pid === "p1" ? { tipo: "grupo", grupoId: "G1" } : pid === "p-revoco" ? { tipo: "numero", numero: "573001234567" } : null),
    pdf: async (id) => (id === "d1" ? { url: "https://firmado/corto", semana: 2, nombreArchivo: "Nutricion_semana_2.pdf" } : null),
    marcarEnviado: async (id) => (id === "e" ? { ok: false, error: "La autorización se revocó" } : ((marcas[id] = "enviado"), { ok: true })),
    marcarError: async (id, e) => { marcas[id] = `error: ${e}`; },
  };
  const canal = new CanalPrueba();
  const res = await despachar(repo, canal);
  check("revisa los 5 pendientes", res.revisados === 5);
  check("envía el PDF y el mensaje del entrenador", marcas.a === "enviado" && marcas.b === "enviado" && res.enviados === 2, marcas);
  check("sin destino: queda en error, no se pierde", /Sin destino/.test(marcas.c ?? ""));
  check("PDF que no existe: error", /PDF/.test(marcas.d ?? ""));
  check("revocó en el instante: queda en error, no 'enviado'", /rechazó/.test(marcas.e ?? ""), marcas.e);
  check("la leyenda del PDF dice la semana y no toca temas clínicos", canal.enviados.some((x) => x.tipo === "documento" && /semana 2/.test(x.contenido) && !RE_TEMA_CLINICO.test(x.contenido)));
  check("al grupo, no a un número, cuando el grupo está activo", canal.enviados.filter((x) => x.contenido.includes("semana 2")).every((x) => x.destino.tipo === "grupo"));

  section("5. Webhook de entrada");
  const q = (o: Record<string, string>) => new URLSearchParams(o);
  check("reto con el token correcto: responde el challenge", respuestaVerificacion(q({ "hub.mode": "subscribe", "hub.verify_token": "secreto", "hub.challenge": "12345" }), "secreto") === "12345");
  check("token equivocado: no", respuestaVerificacion(q({ "hub.mode": "subscribe", "hub.verify_token": "otro", "hub.challenge": "1" }), "secreto") === null);
  check("sin token configurado: no (falla cerrado)", respuestaVerificacion(q({ "hub.mode": "subscribe", "hub.verify_token": "", "hub.challenge": "1" }), "") === null);
  const cuerpo = JSON.stringify({ object: "whatsapp_business_account" });
  const firma = "sha256=" + createHmac("sha256", "app-secret").update(cuerpo).digest("hex");
  check("firma válida: sí", firmaValida(cuerpo, firma, "app-secret"));
  check("cuerpo alterado: no", !firmaValida(cuerpo + " ", firma, "app-secret"));
  check("sin secreto configurado: no (falla cerrado)", !firmaValida(cuerpo, firma, ""));
  check("sin cabecera: no", !firmaValida(cuerpo, null, "app-secret"));
  const payload = {
    object: "whatsapp_business_account",
    entry: [{ changes: [
      { field: "messages", value: { messages: [
        { id: "wamid.A", from: "573001234567", timestamp: "1766000000", type: "text", text: { body: "Hoy no pude hacer el meal prep" }, group_id: "G1" },
        { id: "wamid.B", from: "573001234567", timestamp: "1766000100", type: "image" },
        { from: "573001234567", type: "text", text: { body: "sin id" } },
      ], statuses: [{ id: "wamid.X", status: "read" }] } },
      { field: "account_update", value: {} },
    ] }],
  };
  const msgs = leerMensajes(payload);
  check("lee los mensajes con id y remitente", msgs.length === 2, msgs);
  check("conserva el grupo y el texto", msgs[0].grupoId === "G1" && msgs[0].texto === "Hoy no pude hacer el meal prep");
  check("una imagen se registra sin texto", msgs[1].tipo === "image" && msgs[1].texto === null);
  check("payload ajeno: nada", leerMensajes({ object: "page" }).length === 0 && leerMensajes(null).length === 0);

  done();
}

main();
