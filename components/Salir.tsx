export function Salir() {
  return (
    <form action="/salir" method="post" style={{ display: "inline" }}>
      <button className="btn" type="submit" style={{ padding: "4px 10px", fontSize: 12, borderColor: "currentColor" }}>Salir</button>
    </form>
  );
}
