// src/firebaseClient.js
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  setDoc,
  getDoc,
  deleteDoc,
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

// App principal (para tu app normal)
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Segunda app SOLO para crear usuarios sin cambiar la sesión actual
const adminApp = initializeApp(firebaseConfig, "admin");
const adminAuth = getAuth(adminApp);

// Conectar a emuladores en local
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectAuthEmulator(adminAuth, "http://127.0.0.1:9099");
}

// ---------- Roles ----------
export async function obtenerRol(uid) {
  const ref = doc(db, "roles", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data(); // { superAdmin: true, panelPuestos: [...] }
}

// /roles/{uid} -> asignar rol de panel para un puesto
export async function asignarRolPanel(uid, slug) {
  if (!uid || !slug) return;

  const ref = doc(db, "roles", uid);

  // merge:true para no pisar superAdmin u otros campos
  await setDoc(
    ref,
    {
      superAdmin: false,
      panelPuestos: [slug],
    },
    { merge: true }
  );
}

// ---------- Puestos ----------
export async function listarPuestos() {
  const snap = await getDocs(collection(db, "puestos"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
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

// ---------- Pedidos ----------
export function escucharPedidos(
  slug,
  { incluirEntregados = false, incluirOcultos = false } = {},
  cb
) {
  const ref = collection(db, `puestos/${slug}/pedidos`);

  let constraints = [orderBy("hora", "asc")];

  if (!incluirOcultos) {
    constraints.push(where("visible", "==", true));
  }

  const qRef = query(ref, ...constraints);

  return onSnapshot(qRef, (snap) => {
    let rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    if (!incluirEntregados) {
      rows = rows.filter((p) => p.estado !== "entregado");
    }

    cb(rows);
  });
}

export async function crearPedido(slug, { codigo, nota = "" }) {
  return addDoc(collection(db, `puestos/${slug}/pedidos`), {
    codigo,
    nota,
    estado: "en-fila",
    hora: serverTimestamp(),
    visible: true,
  });
}

export async function actualizarEstado(slug, id, estado) {
  return updateDoc(doc(db, `puestos/${slug}/pedidos/${id}`), { estado });
}

export async function borrarPedido(slug, id) {
  return deleteDoc(doc(db, `puestos/${slug}/pedidos/${id}`));
}

// ---------- Auth (sesión normal de la app) ----------

export function observarAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function loginConEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  console.log("[auth] login ok:", cred.user.uid);
  return cred.user;
}

export async function logout() {
  await signOut(auth);
  console.log("[auth] logout ok");
}

// Crear user SIN cambiar la sesión actual
export async function registrarUsuario(email, password) {
  const cred = await createUserWithEmailAndPassword(adminAuth, email, password);
  console.log("[auth] usuario creado (admin app):", cred.user.uid);
  return cred.user;
}