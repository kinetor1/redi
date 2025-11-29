import { useCallback, useEffect, useMemo, useState } from "react";
import { obtenerRol, loginConEmail, logout, observarAuth } from "../firebaseClient";

export function usePanelAuth(slug) {
  const [user, setUser] = useState(null);
  const [rol, setRol] = useState(null);
  const [authListo, setAuthListo] = useState(false);
  const [cargandoRol, setCargandoRol] = useState(true);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const unsub = observarAuth(async (u) => {
      setUser(u);

      if (u) {
        setCargandoRol(true);
        try {
          const r = await obtenerRol(u.uid);
          setRol(r);
        } catch (err) {
          console.error("[usePanelAuth] error al obtener rol", err);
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

  const puedeVerPanel = useMemo(() => {
    return (
      user &&
      (rol?.superAdmin === true ||
        (Array.isArray(rol?.panelPuestos) && rol.panelPuestos.includes(slug)))
    );
  }, [rol, slug, user]);

  const handleLogin = useCallback(async () => {
    setAuthError("");

    try {
      await loginConEmail(loginEmail.trim(), loginPass);
      setLoginPass("");
    } catch (err) {
      console.error("[usePanelAuth] error login", err);
      setAuthError("Credenciales incorrectas");
    }
  }, [loginEmail, loginPass]);

  const handleLogout = useCallback(async () => {
    await logout();
  }, []);

  return {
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
  };
}
