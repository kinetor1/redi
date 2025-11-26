// src/pages/AdminPuestosPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../App.css";
import {
  listarPuestos,
  crearPuesto,
  observarAuth,
  loginConEmail,
  registrarUsuario,
  obtenerRol,
  asignarRolPanel
} from "../firebaseClient";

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
    const [emailPuesto, setEmailPuesto] = useState("");
  const [passPuesto, setPassPuesto] = useState("");


  const [rol, setRol] = useState(null);
  const [cargandoRol, setCargandoRol] = useState(true);

  // --- Auth / permisos ---
  const [user, setUser] = useState(null);
  const [authListo, setAuthListo] = useState(false);


  // Escuchar sesión + rol
  useEffect(() => {
    const unsub = observarAuth(async (u) => {
      setUser(u);

      if (u) {
        setCargandoRol(true);
        try {
          const r = await obtenerRol(u.uid);
          setRol(r);
        } catch (err) {
          console.error("[AdminPuestosPage] error al obtener rol", err);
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

  // Cargar lista de puestos existentes SOLO si es superAdmin
  useEffect(() => {
    if (!authListo || cargandoRol) return;

    if (!user || !rol || rol.superAdmin !== true) {
      setCargando(false);
      return;
    }

    setCargando(true);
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
  }, [authListo, cargandoRol, user, rol]);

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
    const trimmedEmail = emailPuesto.trim();
    const pass = passPuesto;

    if (!trimmedSlug || !trimmedNombre || !trimmedEmail || !pass || guardando)
      return;

    try {
      setGuardando(true);

      // 1) Crear usuario de Auth para el puesto
      const u = await registrarUsuario(trimmedEmail, pass);
      const nuevoUid = u.uid;

      // 2) Asignar rol para que pueda ver sólo este puesto
      await asignarRolPanel(nuevoUid, trimmedSlug);

      // 3) Crear documento del puesto
      await crearPuesto({
        slug: trimmedSlug,
        nombre: trimmedNombre,
        descripcion: descripcion.trim(),
      });

      // actualizar lista en memoria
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

      // limpiar formulario
      setSlug("");
      setNombre("");
      setDescripcion("");
      setEmailPuesto("");
      setPassPuesto("");

      setMensaje(
        `Puesto y usuario creados ✔  Email: ${trimmedEmail}`
      );
      setTimeout(() => setMensaje(""), 3500);
    } catch (err) {
      console.error("[AdminPuestosPage] error al crear puesto+usuario", err);
      setMensaje("Error al guardar puesto / usuario");
      setTimeout(() => setMensaje(""), 3000);
    } finally {
      setGuardando(false);
    }
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    handleCrear();
  };


  // --- Pantallas según estado de auth ---

  if (!authListo || cargandoRol) {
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

  if (!rol || rol.superAdmin !== true) {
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

  // --- Render normal si sí eres superAdmin ---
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

          {/* 👇 nuevos campos */}
          <label className="panel-label">Email del puesto</label>
          <input
            type="email"
            value={emailPuesto}
            onChange={(e) => setEmailPuesto(e.target.value)}
            placeholder="ej. yolis@redi.mx"
          />

          <label className="panel-label">Password inicial del puesto</label>
          <input
            type="password"
            value={passPuesto}
            onChange={(e) => setPassPuesto(e.target.value)}
            placeholder="******"
          />

          <button
            type="submit"
            disabled={
              guardando ||
              !slug.trim() ||
              !nombre.trim() ||
              !emailPuesto.trim() ||
              !passPuesto
            }
          >
            {guardando ? "Guardando…" : "Guardar puesto y usuario"}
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
      </div>
    </div>
  );
}

export default AdminPuestosPage;