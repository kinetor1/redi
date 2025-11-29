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
  obtenerRol,
} from "../firebaseClient";

const ESTADOS = ["en-fila", "preparando", "listo", "entregado"];

function PanelPage() {
  const { slug } = useParams(); // ej. "Takolandia1"

  // pedidos
  const [pedidos, setPedidos] = useState([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);

  // auth + rol
  const [user, setUser] = useState(null);
  const [rol, setRol] = useState(null);
  const [authListo, setAuthListo] = useState(false);
  const [cargandoRol, setCargandoRol] = useState(true);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [authError, setAuthError] = useState("");

  // crear pedido manual desde el panel (opcional)
  const [nuevoCodigo, setNuevoCodigo] = useState("");
  const [nuevoNota, setNuevoNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // ---- Escuchar sesión y rol ----
  useEffect(() => {
    const unsub = observarAuth(async (u) => {
      setUser(u);

      if (u) {
        setCargandoRol(true);
        try {
          const r = await obtenerRol(u.uid);
          setRol(r);
        } catch (err) {
          console.error("[PanelPage] error al obtener rol", err);
          setRol(null);
        } finally {
          setCargandoRol(false);
        }
      } else {
        setRol(null);
        setCargandoRol(false);
      }

      setAuthListo(true);
    });

    return () => unsub();
  }, []);

  // helper: ¿el usuario actual puede manejar este panel?
  const puedeVerPanel =
    user &&
    (rol?.superAdmin === true ||
      (Array.isArray(rol?.panelPuestos) && rol.panelPuestos.includes(slug)));

  // ---- Escuchar pedidos SOLO si tiene permiso ----
  useEffect(() => {
    if (!authListo || cargandoRol) return;
    if (!puedeVerPanel) {
      setPedidos([]);
      setCargandoPedidos(false);
      return;
    }

    setCargandoPedidos(true);
    const unsub = escucharPedidos(
      slug,
      { incluirEntregados: true, incluirOcultos: true },
      (lista) => {
        const pesoEstado = {
          "en-fila": 1,
          preparando: 2,
          listo: 3,
          entregado: 4,
        };

        const ordenados = (lista || []).slice().sort((a, b) => {
          const pa = pesoEstado[a.estado] ?? 99;
          const pb = pesoEstado[b.estado] ?? 99;

          // 1) Orden por estado
          if (pa !== pb) return pa - pb;

          // 2) Dentro del mismo estado, ordenar por hora
          const getMs = (h) => {
            if (!h) return 0;
            try {
              const d =
                typeof h?.toDate === "function" ? h.toDate() : new Date(h);
              return d.getTime();
            } catch {
              return 0;
            }
          };

          const aMs = getMs(a.hora);
          const bMs = getMs(b.hora);
          return aMs - bMs;
        });

        setPedidos(ordenados);
        setCargandoPedidos(false);
      }
    );

    return () => unsub && unsub();
  }, [authListo, cargandoRol, puedeVerPanel, slug]);

  // ---- Acciones de auth ----

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");

    try {
      await loginConEmail(loginEmail.trim(), loginPass);
      setLoginPass("");
    } catch (err) {
      console.error("[PanelPage] error login", err);
      setAuthError("Credenciales incorrectas.");
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  // ---- Acciones sobre pedidos ----

  const handleCrearPedido = async (e) => {
    e.preventDefault();
    if (!nuevoCodigo.trim() || guardando) return;

    try {
      setGuardando(true);

      await crearPedido(slug, {
        codigo: nuevoCodigo.trim(),
        nota: nuevoNota.trim(),
        estado: "en-fila",
        visible: true,
        creadoEn: new Date().toISOString(),
      });

      setNuevoCodigo("");
      setNuevoNota("");
      setMensaje("Pedido creado ✔");
      setTimeout(() => setMensaje(""), 2500);
    } catch (err) {
      console.error("[PanelPage] error al crear pedido", err);
      setMensaje("Error al crear pedido");
      setTimeout(() => setMensaje(""), 3000);
    } finally {
      setGuardando(false);
    }
  };

  const handleEstado = async (id, estado) => {
    try {
      await actualizarEstado(slug, id, estado);
    } catch (err) {
      console.error("[PanelPage] error al cambiar estado", err);
    }
  };

  const handleMarcarEntregado = async (id) => {
    try {
      await actualizarEstado(slug, id, "entregado");
    } catch (err) {
      console.error("[PanelPage] error al marcar entregado", err);
    }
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

  // ---- Distintas pantallas según estado ----

  if (!authListo || cargandoRol) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Panel de pedidos</h1>
          <p className="subtitle">Verificando permisos…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Panel de pedidos</h1>
          <p className="subtitle">
            Inicia sesión con tu usuario de panel para el puesto{" "}
            <code>{slug}</code>.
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

  if (!puedeVerPanel) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Acceso restringido</h1>
          <p className="subtitle">
            Tu usuario no tiene permiso para ver el panel de este puesto.
          </p>
          <p className="no-results">
            UID actual: <code>{user.uid}</code>
          </p>
          <p className="no-results">
            Rol:{" "}
            <code>
              {rol ? JSON.stringify(rol) : "sin documento en /roles/{uid}"}
            </code>
          </p>

          <Link to="/" className="back-link">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  // ---- Render normal del panel ----
  return (
    <div className="container">
      <div className="card-shell">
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
          <button className="logout-btn" onClick={handleLogout}>
            Cerrar sesión
          </button>

          <Link to="/" className="back-link" style={{ marginTop: "0.5rem" }}>
            ← Volver al inicio
          </Link>
        </div>

        {mensaje && <div className="panel-alert">{mensaje}</div>}

        {/* Formulario para crear pedido rápido */}
        <h3 className="panel-subtitle" style={{ marginTop: "1.5rem" }}>
          Crear pedido
        </h3>
        <form className="panel-form" onSubmit={handleCrearPedido}>
          <label className="panel-label">Código / nombre del pedido</label>
          <input
            value={nuevoCodigo}
            onChange={(e) => setNuevoCodigo(e.target.value)}
            placeholder="Ej. Mesa 4, Juan, Pedido 23"
          />

          <label className="panel-label">Nota (opcional)</label>
          <input
            value={nuevoNota}
            onChange={(e) => setNuevoNota(e.target.value)}
            placeholder="Sin cebolla, bien dorado, etc."
          />

          <button type="submit" disabled={guardando || !nuevoCodigo.trim()}>
            {guardando ? "Guardando…" : "Agregar pedido"}
          </button>
        </form>

        {/* Lista de pedidos */}
        <h3 className="panel-subtitle" style={{ marginTop: "2rem" }}>
          Pedidos en curso
        </h3>

        {cargandoPedidos && <p className="no-results">Cargando pedidos…</p>}

        {!cargandoPedidos && pedidos.length === 0 && (
          <p className="no-results">No hay pedidos por ahora.</p>
        )}

        {!cargandoPedidos && pedidos.length > 0 && (
          <div className="panel-list">
            {pedidos.map((p) => (
              <div
                className={`panel-pedido-row panel-estado-${
                  p.estado || "en-fila"
                }`}
                key={p.id}
              >
                <div className="panel-pedido-info">
                  <div className="panel-codigo">{p.codigo}</div>
                  {p.nota && (
                    <div className="panel-nota">
                      Nota: <span>{p.nota}</span>
                    </div>
                  )}
                  {p.hora && (
                    <div className="panel-hora">
                      Hora: {formatearHora(p.hora)}
                    </div>
                  )}

                  <div className="panel-estado">
                    Estado: {estadoLegible(p.estado)}
                  </div>
                </div>

                <div className="panel-actions">
                  <select
                    value={p.estado || "en-fila"}
                    onChange={(e) => handleEstado(p.id, e.target.value)}
                  >
                    {ESTADOS.map((e) => (
                      <option key={e} value={e}>
                        {estadoLegible(e)}
                      </option>
                    ))}
                  </select>

                  {p.estado !== "entregado" && (
                    <button
                      type="button"
                      onClick={() => handleMarcarEntregado(p.id)}
                    >
                      Marcar entregado
                    </button>
                  )}

                  <button type="button" onClick={() => handleBorrar(p.id)}>
                    Borrar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --- helper para mostrar el estado bonito ---
function estadoLegible(e) {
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

function formatearHora(hora) {
  try {
    const d =
      typeof hora?.toDate === "function" ? hora.toDate() : new Date(hora);

    return d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default PanelPage;
