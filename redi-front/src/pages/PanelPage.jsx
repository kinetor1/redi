import { useParams } from "react-router-dom";
import "../App.css";
import AccessDeniedCard from "../components/panel/AccessDeniedCard";
import CreatePedidoForm from "../components/panel/CreatePedidoForm";
import LoadingCard from "../components/panel/LoadingCard";
import LoginCard from "../components/panel/LoginCard";
import PanelHeader from "../components/panel/PanelHeader";
import PedidosList from "../components/panel/PedidosList";
import { usePanelAuth } from "../hooks/usePanelAuth";
import { usePedidos } from "../hooks/usePedidos";

function PanelPage() {
  const { slug } = useParams();

  const {
    user,
    rol,
    authListo,
    cargandoRol,
    puedeVerPanel,
    loginEmail,
    loginPass,
    setLoginEmail,
    setLoginPass,
    authError,
    setAuthError,
    handleLogin,
    handleLogout,
  } = usePanelAuth(slug);

  const {
    pedidos,
    cargandoPedidos,
    nuevoCodigo,
    nuevoNota,
    guardando,
    mensaje,
    setNuevoCodigo,
    setNuevoNota,
    handleCrearPedido,
    handleEstado,
    handleMarcarEntregado,
    handleBorrar,
  } = usePedidos({ slug, puedeVerPanel, authListo, cargandoRol });

  if (!authListo || cargandoRol) {
    return <LoadingCard />;
  }

  if (!user) {
    return (
      <LoginCard
        slug={slug}
        loginEmail={loginEmail}
        loginPass={loginPass}
        authError={authError}
        onEmailChange={(value) => {
          setAuthError("");
          setLoginEmail(value);
        }}
        onPassChange={(value) => {
          setAuthError("");
          setLoginPass(value);
        }}
        onLogin={handleLogin}
      />
    );
  }

  if (!puedeVerPanel) {
    return <AccessDeniedCard user={user} rol={rol} />;
  }

  return (
    <div className="container">
      <div className="card-shell">
        <PanelHeader slug={slug} onLogout={handleLogout} />

        {mensaje && <div className="panel-alert">{mensaje}</div>}

        <CreatePedidoForm
          nuevoCodigo={nuevoCodigo}
          nuevoNota={nuevoNota}
          guardando={guardando}
          onCodigoChange={setNuevoCodigo}
          onNotaChange={setNuevoNota}
          onSubmit={handleCrearPedido}
        />

        <PedidosList
          pedidos={pedidos}
          cargandoPedidos={cargandoPedidos}
          onEstadoChange={handleEstado}
          onMarcarEntregado={handleMarcarEntregado}
          onBorrar={handleBorrar}
        />
      </div>
    </div>
  );
}

export default PanelPage;
