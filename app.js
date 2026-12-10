import { usingFirebase, subscribe, saveCV, deleteCV } from "./db.js";

const $ = (s) => document.querySelector(s);
const view = $("#view"), title = $("#title"), btnBack = $("#btnBack"), fab = $("#fab");
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initials = (c) => ((c.nombres || "?")[0] + (c.apellidos || "")[0]).toUpperCase();
const fullName = (c) => `${c.nombres || ""} ${c.apellidos || ""}`.trim();
const arr = (v) => (Array.isArray(v) ? v : v ? Object.values(v) : []);

let all = {}, current = "list", query = "", loaded = false, loadError = null;

$("#badge").textContent = usingFirebase ? "● Firebase" : "● Modo local";
$("#badge").className = "badge " + (usingFirebase ? "cloud" : "local");

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2400);
}
function confirmDlg(text, yesLabel = "Eliminar") {
  return new Promise((res) => {
    $("#dialogText").textContent = text; $("#dialogYes").textContent = yesLabel;
    $("#dialog").classList.remove("hidden");
    const done = (v) => { $("#dialog").classList.add("hidden"); res(v); };
    $("#dialogYes").onclick = () => done(true); $("#dialogNo").onclick = () => done(false);
  });
}
function setChrome(name, t, back, showFab) {
  current = name; title.textContent = t;
  btnBack.classList.toggle("hidden", !back); fab.classList.toggle("hidden", !showFab);
  window.scrollTo(0, 0);
}

/* ---------------- LISTA ---------------- */
function renderList() {
  setChrome("list", "Mis Currículums", false, true);
  const ids = Object.keys(all)
    .filter((id) => (fullName(all[id]) + " " + (all[id].profesion || "")).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (all[b].actualizado || 0) - (all[a].actualizado || 0));
  view.innerHTML = `<input class="search" id="q" type="search" placeholder="Buscar por nombre o profesión…" value="${esc(query)}">
    <div id="items"></div>`;
  $("#q").oninput = (e) => { query = e.target.value; fillItems(); };
  fillItems();
  function fillItems() {
    const box = $("#items");
    const list = Object.keys(all)
      .filter((id) => (fullName(all[id]) + " " + (all[id].profesion || "")).toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => (all[b].actualizado || 0) - (all[a].actualizado || 0));
    if (loadError) { box.innerHTML = `<div class="empty"><b>⚠️</b>No se pudo leer Firebase.<br>${esc(loadError)}<br><small>Revisa las reglas de la base de datos y tu conexión.</small></div>`; return; }
    if (!loaded) { box.innerHTML = `<div class="empty">Cargando…</div>`; return; }
    if (!list.length) { box.innerHTML = `<div class="empty"><b>📄</b>${query ? "Sin resultados." : "Aún no hay currículums.<br>Toca ＋ para registrar el primero."}</div>`; return; }
    box.innerHTML = list.map((id) => { const c = all[id]; return `<div class="card item" data-id="${id}">
      <div class="avatar">${esc(initials(c))}</div><div><h3>${esc(fullName(c))}</h3>
      <p>${esc(c.profesion || "Sin profesión")}${c.ciudad ? " · " + esc(c.ciudad) : ""}</p></div></div>`; }).join("");
    box.querySelectorAll(".item").forEach((el) => (el.onclick = () => renderDetail(el.dataset.id)));
  }
}

/* ---------------- DETALLE ---------------- */
function renderDetail(id) {
  const c = all[id]; if (!c) return renderList();
  setChrome("detail", "Currículum", true, false);
  const edu = arr(c.formacion), exp = arr(c.experiencia), hab = arr(c.habilidades), idi = arr(c.idiomas);
  view.innerHTML = `
  <div class="cv-head"><div class="avatar">${esc(initials(c))}</div><h2>${esc(fullName(c))}</h2>
    <div class="role">${esc(c.profesion || "")}</div>
    <div class="contact">${[c.email && "✉ " + c.email, c.telefono && "☎ " + c.telefono, c.ciudad && "📍 " + c.ciudad, c.linkedin && "🔗 " + c.linkedin].filter(Boolean).map(esc).map((x) => `<span>${x}</span>`).join("")}</div></div>
  ${c.resumen ? `<div class="card cv-sec" style="margin-top:12px"><h4>Perfil profesional</h4><p>${esc(c.resumen)}</p></div>` : ""}
  ${exp.length ? `<div class="card cv-sec"><h4>Experiencia laboral</h4>${exp.map((e) => `<div class="tl"><b>${esc(e.cargo)}</b>${esc(e.empresa)}<br>${e.desde || e.hasta ? `<small>${esc(e.desde || "")} – ${esc(e.hasta || "Actualidad")}</small>` : ""}${e.descripcion ? `<p style="margin-top:4px;font-size:14px">${esc(e.descripcion)}</p>` : ""}</div>`).join("")}</div>` : ""}
  ${edu.length ? `<div class="card cv-sec"><h4>Formación académica</h4>${edu.map((e) => `<div class="tl"><b>${esc(e.titulo)}</b>${esc(e.institucion)}<br>${e.desde || e.hasta ? `<small>${esc(e.desde || "")} – ${esc(e.hasta || "En curso")}</small>` : ""}</div>`).join("")}</div>` : ""}
  ${hab.length ? `<div class="card cv-sec"><h4>Habilidades</h4><div class="chips" style="margin:0">${hab.map((h) => `<span class="chip" style="padding:6px 12px">${esc(h)}</span>`).join("")}</div></div>` : ""}
  ${idi.length ? `<div class="card cv-sec"><h4>Idiomas</h4>${idi.map((i) => `<p>${esc(i.idioma)} — <small style="color:var(--mut)">${esc(i.nivel)}</small></p>`).join("")}</div>` : ""}
  <div class="row" style="margin-top:6px"><button class="btn" id="bEdit">Editar</button><button class="btn ghost" id="bShare">Compartir</button><button class="btn danger" id="bDel">Eliminar</button></div>`;
  $("#bEdit").onclick = () => renderForm(id);
  $("#bDel").onclick = async () => {
    if (await confirmDlg(`¿Eliminar el currículum de ${fullName(c)}? Esta acción no se puede deshacer.`)) {
      try { await deleteCV(id); toast("Currículum eliminado"); renderList(); } catch (e) { toast("Error: " + e.message); }
    }
  };
  $("#bShare").onclick = async () => {
    const txt = `CURRÍCULUM — ${fullName(c)}\n${c.profesion || ""}\n${c.email || ""} ${c.telefono || ""}\n\n${c.resumen || ""}\n\nHabilidades: ${hab.join(", ")}`;
    try { if (navigator.share) await navigator.share({ title: "CV " + fullName(c), text: txt }); else { await navigator.clipboard.writeText(txt); toast("Copiado al portapapeles"); } } catch {}
  };
}

/* ---------------- FORMULARIO ---------------- */
const NIVELES = ["Básico", "Intermedio", "Avanzado", "Nativo"];
function renderForm(id) {
  const editing = !!id, c = editing ? all[id] : {};
  setChrome("form", editing ? "Editar currículum" : "Nuevo currículum", true, false);
  const st = { formacion: arr(c.formacion).map((x) => ({ ...x })), experiencia: arr(c.experiencia).map((x) => ({ ...x })), idiomas: arr(c.idiomas).map((x) => ({ ...x })), habilidades: [...arr(c.habilidades)] };
  const v = (k) => esc(c[k] || "");
  view.innerHTML = `<form id="f" novalidate>
  <div class="sec">Datos personales</div><div class="card">
    <div class="g2"><div><label>Nombres *</label><input name="nombres" value="${v("nombres")}" autocomplete="given-name"></div>
    <div><label>Apellidos *</label><input name="apellidos" value="${v("apellidos")}" autocomplete="family-name"></div></div>
    <label>Profesión / cargo</label><input name="profesion" value="${v("profesion")}" placeholder="Ej. Técnico en Computación e Informática">
    <label>Correo electrónico *</label><input name="email" type="email" value="${v("email")}" autocomplete="email">
    <div class="g2"><div><label>Teléfono *</label><input name="telefono" type="tel" inputmode="tel" value="${v("telefono")}"></div>
    <div><label>Ciudad</label><input name="ciudad" value="${v("ciudad")}"></div></div>
    <label>LinkedIn / portafolio</label><input name="linkedin" value="${v("linkedin")}" placeholder="linkedin.com/in/usuario">
    <label>Perfil profesional</label><textarea name="resumen" placeholder="Breve descripción de tu perfil y objetivos">${v("resumen")}</textarea></div>
  <div class="sec">Experiencia laboral</div><div id="expBox"></div><button type="button" class="btn add" id="addExp">＋ Agregar experiencia</button>
  <div class="sec">Formación académica</div><div id="eduBox"></div><button type="button" class="btn add" id="addEdu">＋ Agregar estudio</button>
  <div class="sec">Habilidades</div><div class="card"><div class="row"><input id="habIn" placeholder="Ej. Redes, Python, Excel" style="flex:3"><button type="button" class="btn" id="habAdd" style="flex:1">Añadir</button></div><div class="chips" id="chips"></div></div>
  <div class="sec">Idiomas</div><div id="idiBox"></div><button type="button" class="btn add" id="addIdi">＋ Agregar idioma</button>
  <div class="actions"><button class="btn block" id="bSave" type="submit">${editing ? "Guardar cambios" : "Guardar currículum"}</button></div></form>`;

  const field = (k, i, name, label, ph = "", type = "text") => `<div><label>${label}</label><input type="${type}" data-k="${k}" data-i="${i}" data-n="${name}" value="${esc(st[k][i][name] || "")}" placeholder="${ph}"></div>`;
  function draw() {
    $("#expBox").innerHTML = st.experiencia.map((_, i) => `<div class="entry"><button type="button" class="rm" data-k="experiencia" data-i="${i}">×</button>
      ${field("experiencia", i, "cargo", "Cargo")}${field("experiencia", i, "empresa", "Empresa / institución")}
      <div class="g2">${field("experiencia", i, "desde", "Desde", "2022")}${field("experiencia", i, "hasta", "Hasta", "Actualidad")}</div>
      <label>Funciones</label><textarea data-k="experiencia" data-i="${i}" data-n="descripcion" style="min-height:64px">${esc(st.experiencia[i].descripcion || "")}</textarea></div>`).join("");
    $("#eduBox").innerHTML = st.formacion.map((_, i) => `<div class="entry"><button type="button" class="rm" data-k="formacion" data-i="${i}">×</button>
      ${field("formacion", i, "titulo", "Título / carrera")}${field("formacion", i, "institucion", "Institución")}
      <div class="g2">${field("formacion", i, "desde", "Desde", "2021")}${field("formacion", i, "hasta", "Hasta", "En curso")}</div></div>`).join("");
    $("#idiBox").innerHTML = st.idiomas.map((x, i) => `<div class="entry"><button type="button" class="rm" data-k="idiomas" data-i="${i}">×</button><div class="g2">
      ${field("idiomas", i, "idioma", "Idioma", "Quechua")}<div><label>Nivel</label><select data-k="idiomas" data-i="${i}" data-n="nivel">${NIVELES.map((n) => `<option ${x.nivel === n ? "selected" : ""}>${n}</option>`).join("")}</select></div></div></div>`).join("");
    $("#chips").innerHTML = st.habilidades.map((h, i) => `<span class="chip">${esc(h)}<button type="button" data-h="${i}">×</button></span>`).join("");
  }
  draw();
  const f = $("#f");
  f.addEventListener("input", (e) => { const t = e.target; if (t.dataset.k) st[t.dataset.k][t.dataset.i][t.dataset.n] = t.value; t.classList.remove("err"); });
  f.addEventListener("change", (e) => { const t = e.target; if (t.tagName === "SELECT") st[t.dataset.k][t.dataset.i][t.dataset.n] = t.value; });
  f.addEventListener("click", (e) => {
    const t = e.target;
    if (t.classList.contains("rm")) { st[t.dataset.k].splice(+t.dataset.i, 1); draw(); }
    if (t.dataset.h !== undefined) { st.habilidades.splice(+t.dataset.h, 1); draw(); }
  });
  $("#addExp").onclick = () => { st.experiencia.push({}); draw(); };
  $("#addEdu").onclick = () => { st.formacion.push({}); draw(); };
  $("#addIdi").onclick = () => { st.idiomas.push({ nivel: NIVELES[0] }); draw(); };
  const addHab = () => { const i = $("#habIn"); i.value.split(",").map((s) => s.trim()).filter(Boolean).forEach((s) => !st.habilidades.includes(s) && st.habilidades.push(s)); i.value = ""; draw(); };
  $("#habAdd").onclick = addHab;
  $("#habIn").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); addHab(); } };

  f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(f).entries());
    ["nombres", "apellidos", "email", "telefono"].forEach((n) => f.elements[n].classList.remove("err"));
    const bad = [];
    if (!fd.nombres.trim()) bad.push("nombres");
    if (!fd.apellidos.trim()) bad.push("apellidos");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.email.trim())) bad.push("email");
    if (fd.telefono.replace(/\D/g, "").length < 7) bad.push("telefono");
    if (bad.length) { bad.forEach((n) => f.elements[n].classList.add("err")); f.elements[bad[0]].focus(); return toast("Revisa los campos marcados"); }
    const clean = (l, key) => l.filter((x) => x[key] && x[key].trim());
    const data = {
      ...Object.fromEntries(Object.entries(fd).map(([k, x]) => [k, x.trim()])),
      experiencia: clean(st.experiencia, "cargo"), formacion: clean(st.formacion, "titulo"),
      idiomas: clean(st.idiomas, "idioma"), habilidades: st.habilidades, creado: c.creado || null
    };
    if (!data.creado) delete data.creado;
    const b = $("#bSave"); b.disabled = true; b.textContent = "Guardando…";
    try { await saveCV(id || null, data); toast(editing ? "Cambios guardados ✓" : "Currículum guardado ✓"); renderList(); }
    catch (err) { b.disabled = false; b.textContent = "Guardar"; toast("Error al guardar: " + err.message); }
  };
}

/* ---------------- navegación ---------------- */
btnBack.onclick = () => renderList();
fab.onclick = () => renderForm(null);
document.addEventListener("backbutton", () => (current === "list" ? null : renderList()));

subscribe((data) => { all = data; loaded = true; loadError = null; if (current === "list") renderList(); }, (e) => { loaded = true; loadError = e.message; if (current === "list") renderList(); });
renderList();
