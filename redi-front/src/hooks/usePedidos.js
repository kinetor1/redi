import { useCallback, useEffect, useState } from "react";
import {
  actualizarEstado,
  borrarPedido,
  crearPedido,
  escucharPedidos,
} from "../firebaseClient";

export const ESTADOS = ["en-fila", "preparando", "listo", "entregado"];

export function usePedidos({ slug, puedeVerPanel, authListo, cargandoRol }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);
  const [nuevoCodigo, setNuevoCodigo] = useState("");
  const [nuevoNota, setNuevoNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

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
        const ordenados = ordenarPedidos(lista || []);
        setPedidos(ordenados);
        setCargandoPedidos(false);
      }
    );

    return () => unsub && unsub();
  }, [authListo, cargandoRol, puedeVerPanel, slug]);

  const handleCrearPedido = useCallback(
    async (e) => {
      e?.preventDefault();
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
        setMensaje("Pedido creado");
        setTimeout(() => setMensaje(""), 2500);
      } catch (err) {
        console.error("[usePedidos] error al crear pedido", err);
        setMensaje("Error al crear pedido");
        setTimeout(() => setMensaje(""), 3000);
      } finally {
        setGuardando(false);
      }
    },
    [guardando, nuevoCodigo, nuevoNota, slug]
  );

  const handleEstado = useCallback(
    async (id, estado) => {
      try {
        await actualizarEstado(slug, id, estado);
      } catch (err) {
        console.error("[usePedidos] error al cambiar estado", err);
      }
    },
    [slug]
  );

  const handleMarcarEntregado = useCallback(
    async (id) => {
      await handleEstado(id, "entregado");
    },
    [handleEstado]
  );

  const handleBorrar = useCallback(
    async (id) => {
      const ok = window.confirm("Borrar este pedido?");
      if (!ok) return;
      try {
        await borrarPedido(slug, id);
      } catch (err) {
        console.error("[usePedidos] error al borrar pedido", err);
      }
    },
    [slug]
  );

  return {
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
  };
}

export function estadoLegible(e) {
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

export function formatearHora(hora) {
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

function ordenarPedidos(lista) {
  const pesoEstado = {
    "en-fila": 1,
    preparando: 2,
    listo: 3,
    entregado: 4,
  };

  return lista.slice().sort((a, b) => {
    const pa = pesoEstado[a.estado] ?? 99;
    const pb = pesoEstado[b.estado] ?? 99;

    if (pa !== pb) return pa - pb;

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
}
