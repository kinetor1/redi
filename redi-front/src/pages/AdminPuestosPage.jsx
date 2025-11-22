// src/pages/AdminPuestosPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../App.css";
import {
  listarPuestos,
  crearPuesto,
  observarAuth,
  loginConEmail,
  registrarUsuario,   // 👈 NUEVO
} from "../firebaseClient";

// 👇 UID del súper admin (tú)
const SUPER_ADMIN_UID = "M3uCESuwQbhYW8ZLfoeKCuMX86Y8";

function AdminPuestosPage() {
  const [slug, setSlug] = useState("");
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [puestos, setPuestos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [authError, setAuthError] = useState("");

  // --- Auth / permisos ---
  const [user, setUser] = useState(null);
  const [authListo, setAuthListo] = useState(false);

  // --- Estado para crear usuario de panel ---
  const [nuevoUserEmail, setNuevoUserEmail] = useState("");
  const [nuevoUserPass, setNuevoUserPass] = useState("");
  const [nuevoUserMsg, setNuevoUserMsg] = useState("");
  const [nuevoUserError, setNuevoUserError] = useState("");
  const [nuevoUserUid, setNuevoUserUid] = useState("");

  // Escuchar sesión
  useEffect(() => {
    const unsub = observarAuth((u) => {
      console.log("[AdminPuestosPage] auth user:", u?.uid);
      setUser(u || null);
      setAuthListo(true);
    });
    return () => unsub && unsub();
  }, []);

  // Cargar lista de puestos existentes SOLO si es el súper admin
  useEffect(() => {
    if (!authListo) return;
    if (!user || user.uid !== SUPER_ADMIN_UID) {
      setCargando(false);
      return;
    }

    listarPuestos()
      .then((data) => {
        setPuestos(
          data
            .slice()
            .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""))
        );
        setCargando(false);
      })
      .catch((err) => {
        console.error("[AdminPuestosPage] error al listar puestos", err);
        setCargando(false);
        setMensaje("Error al cargar puestos");
        setTimeout(() => setMensaje(""), 3000);
      });
  }, [authListo, user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");

    try {
      await loginConEmail(loginEmail, loginPass);
      setLoginPass("");
    } catch (err) {
      console.error("Error login", err);
      setAuthError("Credenciales incorrectas");
    }
  };

  const handleCrear = async () => {
    const trimmedSlug = slug.trim();
    const trimmedNombre = nombre.trim();

    if (!trimmedSlug || !trimmedNombre || guardando) return;

    try {
      setGuardando(true);

      await crearPuesto({
        slug: trimmedSlug,
        nombre: trimmedNombre,
        descripcion: descripcion.trim(),
      });

      // actualizar lista en memoria sin volver a llamar Firestore
      setPuestos((prev) => {
        const resto = prev.filter((p) => p.slug !== trimmedSlug);
        return [
          ...resto,
          {
            slug: trimmedSlug,
            nombre: trimmedNombre,
            descripcion: descripcion.trim(),
          },
        ].sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
      });

      setSlug("");
      setNombre("");
      setDescripcion("");
      setMensaje("Puesto guardado ✔");
      setTimeout(() => setMensaje(""), 2500);
    } catch (err) {
      console.error("[AdminPuestosPage] error al guardar puesto", err);
      setMensaje("Error al guardar puesto");
      setTimeout(() => setMensaje(""), 3000);
    } finally {
      setGuardando(false);
    }
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    handleCrear();
  };

  // --- Crear usuario de panel desde aquí ---
  const handleCrearUsuarioPanel = async (e) => {
    e.preventDefault();
    setNuevoUserMsg("");
    setNuevoUserError("");

    const email = nuevoUserEmail.trim();
    const pass = nuevoUserPass;

    if (!email || !pass) {
      setNuevoUserError("Pon email y password.");
      return;
    }

    try {
      const u = await registrarUsuario(email, pass);
      setNuevoUserUid(u.uid);
      setNuevoUserMsg(`Usuario creado. UID: ${u.uid}`);
      setNuevoUserPass("");
    } catch (err) {
      console.error("[AdminPuestosPage] error al crear usuario panel", err);
      setNuevoUserError("No se pudo crear el usuario (revisa email único y password).");
    }
  };

  // --- Pantallas según estado de auth ---

  if (!authListo) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Admin de puestos</h1>
          <p className="subtitle">Verificando permisos…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Admin de puestos</h1>
          <p className="subtitle">
            Inicia sesión con tu usuario de administrador.
          </p>

          <form className="panel-form" onSubmit={handleLogin}>
            <label className="panel-label">Email</label>
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@redi.mx"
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

  if (user.uid !== SUPER_ADMIN_UID) {
    return (
      <div className="container">
        <div className="card-shell">
          <h1>Acceso restringido</h1>
          <p className="subtitle">
            Tu usuario no tiene permiso para ver esta página.
          </p>
          <p className="no-results">
            UID actual: <code>{user.uid}</code>
          </p>
          <Link to="/" className="back-link">
            ← Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  // --- Render normal si sí eres el súper admin ---
  return (
    <div className="container">
      <div className="card-shell">
        <h1>Admin de puestos</h1>
        <p className="subtitle">
          Página sólo para crear puestos “reales” en el emulador.
        </p>

        <Link to="/" className="back-link">
          ← Volver al inicio
        </Link>

        {mensaje && <div className="panel-alert">{mensaje}</div>}

        {/* Formulario para crear/actualizar un puesto */}
        <form className="panel-form" onSubmit={handleSubmitForm}>
          <label className="panel-label">ID / slug del puesto</label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Ej. Yolis1"
          />

          <label className="panel-label">Nombre para mostrar</label>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Gorditas Yolis"
          />

          <label className="panel-label">Descripción (opcional)</label>
          <input
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Gorditas de guisos, tacos, etc."
          />

          <button
            type="submit"
            disabled={guardando || !slug.trim() || !nombre.trim()}
          >
            {guardando ? "Guardando…" : "Guardar puesto"}
          </button>
        </form>

        {/* Lista de puestos ya creados */}
        <h3 className="panel-subtitle">Puestos existentes</h3>

        {cargando && <p className="no-results">Cargando puestos…</p>}

        {!cargando && puestos.length === 0 && (
          <p className="no-results">Todavía no hay puestos creados.</p>
        )}

        {!cargando && puestos.length > 0 && (
          <div className="panel-list">
            {puestos.map((p) => (
              <div className="panel-pedido-row" key={p.slug}>
                <div className="panel-pedido-info">
                  <div className="panel-codigo">{p.nombre}</div>
                  <div className="panel-nota">ID: {p.slug}</div>
                  {p.descripcion && (
                    <div className="panel-hora">{p.descripcion}</div>
                  )}
                </div>

                <div className="panel-actions">
                  <Link to={`/puestos/${p.slug}`} className="back-link">
                    Ver público
                  </Link>
                  <Link to={`/panel/${p.slug}`} className="back-link">
                    Abrir panel
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- NUEVA SECCIÓN: crear usuario de panel --- */}
        <h3 className="panel-subtitle" style={{ marginTop: "2rem" }}>
          Crear usuario para panel
        </h3>
        <p className="subtitle">
          Crea aquí el usuario de Firebase Auth para la doña. Después copia el UID y
          agrégalo al mapa <code>PANEL_OWNERS</code> de <code>PanelPage.jsx</code>.
        </p>

        <form className="panel-form" onSubmit={handleCrearUsuarioPanel}>
          <label className="panel-label">Email del puesto</label>
          <input
            type="email"
            value={nuevoUserEmail}
            onChange={(e) => setNuevoUserEmail(e.target.value)}
            placeholder="ej. yolis@redi.mx"
          />

          <label className="panel-label">Password inicial</label>
          <input
            type="password"
            value={nuevoUserPass}
            onChange={(e) => setNuevoUserPass(e.target.value)}
            placeholder="******"
          />

          {nuevoUserError && (
            <div className="panel-alert">{nuevoUserError}</div>
          )}
          {nuevoUserMsg && (
            <div className="panel-alert">
              {nuevoUserMsg}
              {nuevoUserUid && (
                <div style={{ marginTop: "0.25rem", fontSize: "0.85rem" }}>
                  <strong>UID:</strong> <code>{nuevoUserUid}</code>
                </div>
              )}
            </div>
          )}

          <button type="submit">Crear usuario de panel</button>
        </form>
      </div>
    </div>
  );
}

export default AdminPuestosPage;