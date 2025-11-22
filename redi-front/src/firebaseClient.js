// src/firebaseClient.js
import { initializeApp } from "firebase/app";
import {
  getFirestore, connectFirestoreEmulator,
  collection, doc, getDocs, addDoc, updateDoc, onSnapshot,
  query, where, orderBy, serverTimestamp, setDoc, getDoc, deleteDoc
} from "firebase/firestore";
import {
  getAuth,
  connectAuthEmulator,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
} from "firebase/auth";

// Config dummy: en emulador no se valida, pero se requiere initializeApp
const firebaseConfig = {
  apiKey: "demo",
  authDomain: "demo.firebaseapp.com",
  projectId: "red-app-pepe-2025", // <-- usa tu Project ID real
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// --- Auth ---
export const auth = getAuth(app);

// Conectar a emulador local automáticamente en dev
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
}

// Helpers simples que usaremos en las páginas:
export async function listarPuestos() {
  const snap = await getDocs(collection(db, "puestos"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export function escucharPedidos(
  slug,
  { incluirEntregados = false, incluirOcultos = false } = {},
  cb
) {
  const ref = collection(db, `puestos/${slug}/pedidos`);

  let constraints = [orderBy("hora", "asc")];

  // Solo mostrar visibles por defecto
  if (!incluirOcultos) {
    constraints.push(where("visible", "==", true));
  }

  const qRef = query(ref, ...constraints);

  return onSnapshot(qRef, (snap) => {
    let rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Si no queremos entregados, filtramos en cliente (evitas broncas de índices con "!=")
    if (!incluirEntregados) {
      rows = rows.filter(p => p.estado !== "entregado");
    }

    cb(rows);
  });
}

export async function crearPedido(slug, { codigo, nota = "" }) {
  return addDoc(collection(db, `puestos/${slug}/pedidos`), {
    codigo,
    nota,
    estado: "en-fila",
    hora: serverTimestamp(),   // 👈 Timestamp de Firestore
    visible: true,             // 👈 por defecto todos visibles
  });
}


export async function actualizarEstado(slug, id, estado) {
  return updateDoc(doc(db, `puestos/${slug}/pedidos/${id}`), { estado });
}

export async function borrarPedido(slug, id) {   // 👈 NUEVO
  return deleteDoc(doc(db, `puestos/${slug}/pedidos/${id}`));
}

export async function crearPuesto({ slug, nombre, descripcion }) {
  const ref = doc(db, "puestos", slug);
  await setDoc(ref, {
    slug,
    nombre,
    descripcion,
  });
}

export async function obtenerPuesto(slug) {
  const ref = doc(db, "puestos", slug);
  const snap = await getDoc(ref);

  console.log("[obtenerPuesto] slug:", slug, "existe:", snap.exists());

  if (!snap.exists()) return null;

  const data = { id: snap.id, ...snap.data() };
  console.log("[obtenerPuesto] data:", data);
  return data;
}

// --- Helpers de autenticación ---

// observar cambios de sesión (para hooks)
export function observarAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

// login simple con email/password
export async function loginConEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  console.log("[auth] login ok:", cred.user.uid);
  return cred.user;
}

// logout
export async function logout() {
  await signOut(auth);
  console.log("[auth] logout ok");
}

// solo para emulador / bootstrap: crear user
export async function registrarUsuario(email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  console.log("[auth] usuario creado:", cred.user.uid);
  return cred.user;
}