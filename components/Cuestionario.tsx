"use client";
/**
 * Formulario de la preconsulta. Renderiza los cuestionarios del motor tal cual (mismas
 * preguntas, mismos valores) paso a paso y envía TODO al final; el servidor valida y
 * recalcula. El borrador se guarda en este navegador (localStorage) por comodidad.
 */
import { useEffect, useMemo, useState } from "react";
import type { Answers, Question, Questionnaire } from "@/lib/motor/questionnaires/types";
import { isVisible } from "@/lib/motor/questionnaires/types";

type Paso = { key: string; questionnaire: Questionnaire };
const CLAVE = "tas-preconsulta-borrador";

export function Cuestionario({ pasos, accion }: { pasos: Paso[]; accion: (fd: FormData) => void }) {
  const [i, setI] = useState(0);
  const [resp, setResp] = useState<Record<string, Answers>>({});
  const [faltan, setFaltan] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CLAVE);
      if (raw) setResp(JSON.parse(raw));
    } catch { /* sin almacenamiento: se empieza en blanco */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(resp)); } catch { /* ignorar */ }
  }, [resp]);

  const paso = pasos[i];
  const ans = useMemo(() => resp[paso.key] ?? {}, [resp, paso.key]);
  const set = (id: string, v: string | string[] | number) => setResp((r) => ({ ...r, [paso.key]: { ...(r[paso.key] ?? {}), [id]: v } }));

  function validar(): boolean {
    const f = paso.questionnaire.questions
      .filter((q) => q.required && isVisible(q, ans))
      .filter((q) => { const v = ans[q.id]; return v === undefined || v === "" || (Array.isArray(v) && v.length === 0); })
      .map((q) => q.id);
    setFaltan(f);
    return f.length === 0;
  }

  function campo(q: Question) {
    const v = ans[q.id];
    if (q.type === "single") {
      return q.options?.map((o) => (
        <label key={o.value} className="check">
          <input type="radio" name={q.id} checked={v === o.value} onChange={() => set(q.id, o.value)} /> {o.label}
        </label>
      ));
    }
    if (q.type === "multi") {
      const arr = Array.isArray(v) ? v.map(String) : [];
      return q.options?.map((o) => (
        <label key={o.value} className="check">
          <input
            type="checkbox"
            checked={arr.includes(o.value)}
            onChange={(e) => {
              let next = e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value);
              const excl = ["none", "nothing", "never"];
              if (e.target.checked && excl.includes(o.value)) next = [o.value];
              else if (e.target.checked) next = next.filter((x) => !excl.includes(x));
              set(q.id, next);
            }}
          />{" "}
          {o.label}
        </label>
      ));
    }
    if (q.type === "number") {
      return <input type="number" inputMode="decimal" value={v === undefined ? "" : String(v)} onChange={(e) => set(q.id, e.target.value === "" ? "" : Number(e.target.value))} placeholder={q.placeholder} />;
    }
    return <textarea value={v === undefined ? "" : String(v)} onChange={(e) => set(q.id, e.target.value)} placeholder={q.placeholder} />;
  }

  return (
    <div>
      <p className="mono muted">Paso {i + 1} de {pasos.length} · {paso.questionnaire.title}</p>
      <div style={{ height: 2, background: "var(--tas-lab-grey)", margin: "8px 0 24px" }}>
        <div style={{ height: 2, width: `${((i + 1) / pasos.length) * 100}%`, background: "var(--tas-black)" }} />
      </div>
      {paso.questionnaire.questions.filter((q) => isVisible(q, ans)).map((q) => (
        <fieldset key={q.id} aria-invalid={faltan.includes(q.id)} style={faltan.includes(q.id) ? { borderColor: "var(--tas-black)", borderWidth: 2 } : undefined}>
          <legend>{q.text}{q.required ? " *" : ""}</legend>
          {q.hint && <p className="muted" style={{ fontSize: 12, marginTop: 0 }}>{q.hint}</p>}
          {campo(q)}
          {faltan.includes(q.id) && <p style={{ fontSize: 12 }}><strong>Falta esta respuesta.</strong></p>}
        </fieldset>
      ))}
      <div className="row" style={{ marginTop: 24 }}>
        {i > 0 && <button className="btn" type="button" onClick={() => setI(i - 1)}>Atrás</button>}
        {i < pasos.length - 1 ? (
          <button className="btn btn-dark" type="button" onClick={() => { if (validar()) { setI(i + 1); window.scrollTo(0, 0); } }}>Siguiente</button>
        ) : (
          <form action={(fd) => { if (!validar()) return; fd.set("respuestas", JSON.stringify(resp)); try { localStorage.removeItem(CLAVE); } catch {} accion(fd); }}>
            <button className="btn btn-primary" type="submit">Enviar a mi médico</button>
          </form>
        )}
      </div>
    </div>
  );
}
