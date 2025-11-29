import { Link } from "react-router-dom";

function AccessDeniedCard({ user, rol }) {
  return (
    <div className="container">
      <div className="card-shell">
        <h1>Acceso restringido</h1>
        <p className="subtitle">
          Tu usuario no tiene permiso para ver el panel de este puesto.
        </p>
        <p className="no-results">
          UID actual: <code>{user?.uid}</code>
        </p>
        <p className="no-results">
          Rol: <code>{rol ? JSON.stringify(rol) : "sin documento en /roles/{uid}"}</code>
        </p>

        <Link to="/" className="back-link">
          &lt;- Volver al inicio
        </Link>
      </div>
    </div>
  );
}

export default AccessDeniedCard;
