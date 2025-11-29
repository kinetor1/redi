function LoadingCard({ message = "Verificando permisos..." }) {
  return (
    <div className="container">
      <div className="card-shell">
        <h1>Panel de pedidos</h1>
        <p className="subtitle">{message}</p>
      </div>
    </div>
  );
}

export default LoadingCard;
