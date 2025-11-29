import { ESTADOS, estadoLegible, formatearHora } from "../../hooks/usePedidos";

function PedidosList({
  pedidos,
  cargandoPedidos,
  onEstadoChange,
  onMarcarEntregado,
  onBorrar,
}) {
  return (
    <>
      <h3 className="panel-subtitle" style={{ marginTop: "2rem" }}>
        Pedidos en curso
      </h3>

      {cargandoPedidos && <p className="no-results">Cargando pedidos...</p>}

      {!cargandoPedidos && pedidos.length === 0 && (
        <p className="no-results">No hay pedidos por ahora.</p>
      )}

      {!cargandoPedidos && pedidos.length > 0 && (
        <div className="panel-list">
          {pedidos.map((p) => (
            <PedidoRow
              key={p.id}
              pedido={p}
              onEstadoChange={onEstadoChange}
              onMarcarEntregado={onMarcarEntregado}
              onBorrar={onBorrar}
            />
          ))}
        </div>
      )}
    </>
  );
}

function PedidoRow({ pedido, onEstadoChange, onMarcarEntregado, onBorrar }) {
  const estado = pedido.estado || "en-fila";

  return (
    <div className={`panel-pedido-row panel-estado-${estado}`} key={pedido.id}>
      <div className="panel-pedido-info">
        <div className="panel-codigo">{pedido.codigo}</div>
        {pedido.nota && (
          <div className="panel-nota">
            Nota: <span>{pedido.nota}</span>
          </div>
        )}
        {pedido.hora && (
          <div className="panel-hora">Hora: {formatearHora(pedido.hora)}</div>
        )}

        <div className="panel-estado">Estado: {estadoLegible(estado)}</div>
      </div>

      <div className="panel-actions">
        <select value={estado} onChange={(e) => onEstadoChange(pedido.id, e.target.value)}>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {estadoLegible(e)}
            </option>
          ))}
        </select>

        {estado !== "entregado" && (
          <button type="button" onClick={() => onMarcarEntregado(pedido.id)}>
            Marcar entregado
          </button>
        )}

        <button type="button" onClick={() => onBorrar(pedido.id)}>
          Borrar
        </button>
      </div>
    </div>
  );
}

export default PedidosList;
