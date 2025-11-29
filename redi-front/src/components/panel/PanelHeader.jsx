import { Link } from "react-router-dom";

function PanelHeader({ slug, onLogout }) {
  return (
    <>
      <h1>Panel de pedidos</h1>
      <p className="subtitle">
        Puesto: <code>{slug}</code>
      </p>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <button className="logout-btn" onClick={onLogout}>
          Cerrar sesion
        </button>

        <Link to="/" className="back-link" style={{ marginTop: "0.5rem" }}>
          &lt;- Volver al inicio
        </Link>
      </div>
    </>
  );
}

export default PanelHeader;
