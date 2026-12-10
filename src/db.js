import { initializeApp } from "firebase/app";
import { getDatabase, ref, push, set, remove, onValue } from "firebase/database";
import { firebaseConfig } from "./firebase-config.js";

export const usingFirebase = !JSON.stringify(firebaseConfig).includes("PEGA_AQUI");
const NODE = "curriculums";
const LS = "cv_local_db";

let db = null;
if (usingFirebase) db = getDatabase(initializeApp(firebaseConfig));

// ---- modo local (respaldo para pruebas sin Firebase) ----
const localRead = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
const localWrite = (o) => localStorage.setItem(LS, JSON.stringify(o));
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(localRead()));

export function subscribe(cb, onError) {
  if (usingFirebase) {
    return onValue(ref(db, NODE), (s) => cb(s.val() || {}), (e) => onError && onError(e));
  }
  listeners.add(cb); cb(localRead());
  return () => listeners.delete(cb);
}

export async function saveCV(id, data) {
  data.actualizado = Date.now();
  if (usingFirebase) {
    const r = id ? ref(db, `${NODE}/${id}`) : push(ref(db, NODE));
    if (!id) data.creado = Date.now();
    await set(r, data);
    return;
  }
  const all = localRead();
  const key = id || "l" + Date.now().toString(36);
  if (!id) data.creado = Date.now(); else data.creado = all[key]?.creado || Date.now();
  all[key] = data; localWrite(all); emit();
}

export async function deleteCV(id) {
  if (usingFirebase) return remove(ref(db, `${NODE}/${id}`));
  const all = localRead(); delete all[id]; localWrite(all); emit();
}
