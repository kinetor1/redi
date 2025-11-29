function CreatePedidoForm({
  nuevoCodigo,
  nuevoNota,
  guardando,
  onCodigoChange,
  onNotaChange,
  onSubmit,
}) {
  return (
    <>
      <h3 className="panel-subtitle" style={{ marginTop: "1.5rem" }}>
        Crear pedido
      </h3>
      <form className="panel-form" onSubmit={onSubmit}>
        <label className="panel-label">Codigo / nombre del pedido</label>
        <input
          value={nuevoCodigo}
          onChange={(e) => onCodigoChange(e.target.value)}
          placeholder="Ej. Mesa 4, Juan, Pedido 23"
        />

        <label className="panel-label">Nota (opcional)</label>
        <input
          value={nuevoNota}
          onChange={(e) => onNotaChange(e.target.value)}
          placeholder="Sin cebolla, bien dorado, etc."
        />

        <button type="submit" disabled={guardando || !nuevoCodigo.trim()}>
          {guardando ? "Guardando..." : "Agregar pedido"}
        </button>
      </form>
    </>
  );
}

export default CreatePedidoForm;
