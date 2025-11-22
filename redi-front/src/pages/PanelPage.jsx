// src/pages/PanelPage.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import "../App.css";
import {
  escucharPedidos,
  crearPedido,
  actualizarEstado,
  borrarPedido,
  observarAuth,
  loginConEmail,
  logout,
} from "../firebaseClient";

const ESTADOS = ["en-fila", "preparando", "listo", "entregado"];

// 👇 UID del súper admin (tú)
const SUPER_ADMIN_UID = "M3uCESuwQbhYW8ZLfoeKCuMX86Y8";

// 👇 Mapa de quién puede ver cada panel (por ahora hardcodeado para emulador)
const PANEL_OWNERS = {
  Yolis1: "RxrRE6Zx3yj49FunV3d1pqMushF7",     // yolis@redi.mx
  LasGueras1: "ejqfh2YAN6vrp5ThRHEORid4ksOaj" // lasgueras@redi.mx
};

function userPuedeVerPanel(user, slug) {
  if (!user) return false;
  if (user.uid === SUPER_ADMIN_UID) return true; // tú puedes ver todos
  const ownerUid = PANEL_OWNERS[slug];
  return ownerUid && ownerUid === user.uid;
}

// helper para manejar Timestamp / número / string
function toJSDate(hora) {
  if (!hora) return null;

  if (typeof hora?.toDate === "function") {
    return hora.toDate();
  }
  if (typeof hora?.seconds === "number") {
    return new Date(hora.seconds * 1000);
  }
  return new Date(hora);
}

function PanelPage() {
  const { slug } = useParams(); // ej. "Yolis1"

  const [pedidos, setPedidos] = useState([]);
  const [nuevoCodigo, setNuevoCodigo] = useState("");
  const [nuevaNota, setNuevaNota] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // --- Auth ---
  const [user, setUser] = useState(null);
  const [authListo, setAuthListo] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [authError, setAuthError] = useState("");

  // Escuchar sesión de Firebase Auth
  useEffect(() => {
    const unsub = observarAuth((u) => {
      console.log("[PanelPage] auth user:", u?.uid);
      setUser(u || null);
      setAuthListo(true);
    });
    return () => unsub && unsub();
  }, []);

  // Escuchar todos los pedidos (incluyendo entregados y ocultos)
  useEffect(() => {
    if (!authListo) return;
    if (!userPuedeVerPanel(user, slug)) return;

    const unsub = escucharPedidos(
      slug,
      { incluirEntregados: true, incluirOcultos: true },
      (rows) => {
        setPedidos(rows); // ya vienen ordenados por hora asc
      }
    );

    return () => unsub && unsub();
  }, [slug, user, authListo]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");

    try {
      await loginConEmail(loginEmail, loginPass);
      setLoginPass("");
    } catch (err) {
      console.error("[PanelPage] error login", err);
      setAuthError("Credenciales incorrectas");
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const handleCrear = async () => {
    const codigoTrim = nuevoCodigo.trim();
    if (!codigoTrim || guardando) return;

    try {
      setGuardando(true);
      await crearPedido(slug, {
        codigo: codigoTrim,
        nota: nuevaNota.trim(),
      });
      setNuevoCodigo("");
      setNuevaNota("");
      setMensaje("Pedido agregado ✔");

      setTimeout(() => setMensaje(""), 2500);
    } catch (err) {
      console.error("[PanelPage] error al crear pedido", err);
      setMensaje("Error al agregar pedido");
      setTimeout(() => setMensaje(""), 3000);
    } finally {
      setGuardando(false);
    }
  };

  // Para que Enter en el input de código guarde
  const handleSubmitForm = (e) => {
    e.preventDefault();
    handleCrear();
  };

  const handleEstado = async (id, estado) => {
    await actualizarEstado(slug, id, estado);
  };

  const handleMarcarEntregado = async (id) => {
    await actualizarEstado(slug, id, "entregado");
  };

  const handleBorrar = async (id) => {
    const ok = window.confirm("¿Borrar este pedido?");
    if (!ok) return;
    try {
      await borrarPedido(slug, id);
    } catch (err) {
      console.error("[PanelPage] error al borrar pedido", err);
    }
  };

  // aplicar filtro en memoria
  const pedidosFiltrados = pedidos.filter((p) =>
    filtroEstado === "todos" ? true : p.estado === filtroEstado
  );

  // --- Pantallas según estado de auth ---

  if (!authListo) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>{slug}</h1>
          <p className="subtitle">Verificando sesión…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>{slug}</h1>
          <p className="subtitle">
            Inicia sesión para administrar este puesto.
          </p>

          <form className="panel-form" onSubmit={handleLogin}>
            <label className="panel-label">Email</label>
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="ej. yolis@redi.mx"
            />

            <label className="panel-label">Password</label>
            <input
              type="password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="******"
            />

            {authError && <div className="panel-alert">{authError}</div>}

            <button type="submit">Iniciar sesión</button>
          </form>

          <Link to="/" className="back-link">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (!userPuedeVerPanel(user, slug)) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Acceso restringido</h1>
          <p className="subtitle">
            Tu usuario no tiene permiso para el panel de <strong>{slug}</strong>.
          </p>
          <p className="no-results">
            UID actual: <code>{user.uid}</code>
          </p>
          <button type="button" className="panel-btn-small" onClick={handleLogout}>
            Cerrar sesión
          </button>
          <Link to="/" className="back-link">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  // --- Render normal si sí tiene permiso ---
  return (
    <div className="container">
      <div className="card-shell">
        <h1>{slug}</h1>
        <p className="subtitle">
          Panel del puesto (sesión iniciada como {user.email})
        </p>

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Link to="/" className="back-link">
            ← Volver al inicio
          </Link>
          <button
            type="button"
            className="panel-btn-small"
            onClick={handleLogout}
          >
            Cerrar sesión
          </button>
        </div>

        {/* Mensaje de feedback */}
        {mensaje && <div className="panel-alert">{mensaje}</div>}

        {/* Formulario para agregar pedido */}
        <form className="panel-form" onSubmit={handleSubmitForm}>
          <label className="panel-label">Código del pedido</label>
          <input
            value={nuevoCodigo}
            onChange={(e) => setNuevoCodigo(e.target.value)}
            placeholder="Ej. Carmen25"
          />

          <label className="panel-label">Nota (opcional)</label>
          <input
            value={nuevaNota}
            onChange={(e) => setNuevaNota(e.target.value)}
            placeholder="sin crema, para llevar…"
          />

          <button
            type="submit"
            disabled={guardando || !nuevoCodigo.trim()}
          >
            {guardando ? "Guardando…" : "Agregar pedido"}
          </button>
        </form>

        {/* Filtro por estado */}
        <div className="panel-filtros">
          <span className="panel-label">Ver:</span>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="todos">Todos</option>
            <option value="en-fila">En fila</option>
            <option value="preparando">Preparando</option>
            <option value="listo">Listo</option>
            <option value="entregado">Entregados</option>
          </select>
        </div>

        {/* Lista de pedidos existentes */}
        <h3 className="panel-subtitle">Pedidos</h3>
        <div className="panel-list">
          {pedidosFiltrados.map((p) => {
            const fecha = toJSDate(p.hora);

            return (
              <div className="panel-pedido-row" key={p.id}>
                <div className="panel-pedido-info">
                  <div className="panel-codigo">{p.codigo}</div>
                  {p.nota && <div className="panel-nota">Nota: {p.nota}</div>}
                  {fecha && (
                    <div className="panel-hora">
                      {fecha.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                </div>

                <div className="panel-actions">
                  <select
                    value={p.estado}
                    onChange={(e) => handleEstado(p.id, e.target.value)}
                  >
                    {ESTADOS.map((est) => (
                      <option key={est} value={est}>
                        {formatearEstado(est)}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="panel-btn-small"
                    onClick={() => handleMarcarEntregado(p.id)}
                  >
                    Marcar entregado
                  </button>

                  <button
                    type="button"
                    className="panel-btn-small panel-btn-danger"
                    onClick={() => handleBorrar(p.id)}
                  >
                    Borrar
                  </button>
                </div>
              </div>
            );
          })}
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

export default PanelPage;