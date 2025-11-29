// src/pages/PuestoPage.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import "../App.css";
import { escucharPedidos, obtenerPuesto } from "../firebaseClient";

function PuestoPage() {
  const { slug } = useParams(); // Takolandia1
  const [pedidos, setPedidos] = useState([]);
  const [puesto, setPuesto] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // Cargar datos del puesto (nombre, descripcion)
    async function cargarPuesto() {
      try {
        const data = await obtenerPuesto(slug);
        console.log("[PuestoPage] resultado obtenerPuesto:", data);
        setPuesto(data);
      } catch (err) {
        console.error("[PuestoPage] error al obtener puesto:", err);
      }
    }

    cargarPuesto();

    const unsubscribe = escucharPedidos(
      slug,
      { incluirEntregados: false, incluirOcultos: false },
      (rows) => {
        setPedidos(rows);
        setCargando(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [slug]);

  // log adicional cada vez que cambie puesto
  useEffect(() => {
    console.log("[PuestoPage] state puesto cambió:", puesto);
  }, [puesto]);

  const handleIrAPanel = (event) => {
    const ok = window.confirm("Ingresar con las credenciales del puesto?");
    if (!ok) {
      event.preventDefault();
    }
  };

  const titulo = puesto?.nombre || slug;

  return (
    <div className="container">
      <div className="card-shell">
        {/* fila superior: botón del panel en la esquina derecha */}
        <div className="puesto-top-row">
          <Link
            to={`/panel/${slug}`}
            className="icon-button"
            onClick={handleIrAPanel}
            aria-label="Abrir panel del puesto"
          >
            {/* aquí puedes cambiar el emoji por ✏️, 👤, etc. */}
            ✏️
          </Link>
        </div>
        <h1>{titulo}</h1>
        <p className="subtitle">
          {puesto?.descripcion || "Pedidos de este puesto"}
        </p>

        <Link to="/" className="back-link">
          ← Volver a buscar
        </Link>

        <div className="pedidos-list">
          {cargando && <p className="no-results">Cargando pedidos…</p>}

          {!cargando && pedidos.length === 0 && (
            <p className="no-results">
              Todavía no hay pedidos para este puesto.
            </p>
          )}

          {pedidos.map((p) => (
            <div
              key={p.id}
              className={`pedido-card estado-${p.estado || "en-fila"}`}
            >
              <div className="pedido-codigo">{p.codigo}</div>
              <div className="pedido-estado">{formatearEstado(p.estado)}</div>
              {p.nota && <div className="pedido-nota">Nota: {p.nota}</div>}
              {p.hora && (
                <div className="pedido-hora">
                  {new Date(p.hora.toDate?.() ?? p.hora).toLocaleTimeString(
                    [],
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function formatearEstado(e) {
  switch (e) {
    case "en-fila":
      return "En fila";
    case "preparando":
      return "Preparando";
    case "listo":
      return "Listo para entregar";
    case "entregado":
      return "Entregado";
    default:
      return e || "En fila";
  }
}

export default PuestoPage;
