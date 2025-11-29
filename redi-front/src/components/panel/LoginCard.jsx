import { Link } from "react-router-dom";

function LoginCard({
  slug,
  loginEmail,
  loginPass,
  authError,
  onEmailChange,
  onPassChange,
  onLogin,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin();
  };

  return (
    <div className="container">
      <div className="card-shell">
        <h1>Panel de pedidos</h1>
        <p className="subtitle">
          Inicia sesion con tu usuario de panel para el puesto <code>{slug}</code>.
        </p>

        <form className="panel-form" onSubmit={handleSubmit}>
          <label className="panel-label">Email</label>
          <input
            type="email"
            value={loginEmail}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="ej. yolis@redi.mx"
          />

          <label className="panel-label">Password</label>
          <input
            type="password"
            value={loginPass}
            onChange={(e) => onPassChange(e.target.value)}
            placeholder="******"
          />

          {authError && <div className="panel-alert">{authError}</div>}

          <button type="submit">Iniciar sesion</button>
        </form>

        <Link to="/" className="back-link">
          &lt;- Volver al inicio
        </Link>
      </div>
    </div>
  );
}

export default LoginCard;
