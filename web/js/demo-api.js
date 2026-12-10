/* GENERADO por tools/build-demo.mjs a partir de server/store.mjs y server/server.mjs: no editar a mano.
   Modo demo sin servidor (GitHub Pages o ?demo=1): las llamadas a /api/* se atienden aquí, en el navegador,
   con la misma lógica que el servidor real. Los datos se guardan en este navegador y se regeneran cada día. */
(function () {
  "use strict";
  var DEMO = /\.github\.io$/.test(location.hostname) || location.protocol === "file:" || /[?&]demo=1\b/.test(location.search);
  if (!DEMO) return;
  window.NACAR_DEMO = true;
  var KEY = "nacarDemoDB";
  var rnd = function (n) { return crypto.getRandomValues(new Uint8Array(n)); };
  var hex = function (n) { return Array.from(rnd(n), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); };

  /* ===== server/store.mjs ===== */
// Almacén de datos del piloto: profesionales, citas y ajustes en un JSON local.
// Toda la lógica de horarios (también partidos), duración de tratamientos, disponibilidad, asignación de profesional,
// recordatorios y seguimientos vive aquí, y la usan el asistente (web, WhatsApp y teléfono), el formulario de cita y el panel.

const TZ = "Europe/Madrid";

/* ---------- Datos de la clínica (misma fuente que la web: web/js/data.js) ---------- */
function loadSite() { return window; }
const SITE_DATA = loadSite();

// Catálogo plano de tratamientos (cada uno sabe su categoría)
const SERVICE_LIST = SITE_DATA.SERVICES.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id, catTitle: c.title })));
const BOOKABLE = SERVICE_LIST.filter((s) => s.reservable !== false);
const svc = (id) => SERVICE_LIST.find((s) => s.id === id);

/* ---------- Utilidades de fecha/hora ---------- */
const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const toHHMM = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s + "T12:00:00Z"));
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
function nowLocal() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
const fmtDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const normPhone = (s) => String(s || "").replace(/\D/g, "").slice(-9);
const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Franjas de apertura de un día (["10:00–20:30"] o, con horario partido, ["10:00–14:00", "16:00–20:00"])
function windowsFor(date) {
  const wd = weekday(date);
  const row = SITE_DATA.SITE.hours.find((h) => h.dias.includes(wd));
  return row ? row.slots : [];
}
const parseWin = (w) => { const [a, b] = w.split(/[–-]/).map((x) => toMin(x.trim())); return [a, b <= a ? b + 1440 : b]; };
const nextOpenDay = (from) => { for (let i = 1; i <= 14; i++) { const f = addDays(from, i); if (windowsFor(f).length) return f; } return addDays(from, 1); };

/* ---------- Base de datos ---------- */
const DEFAULT_SETTINGS = {
  intervaloMin: 30,           // cada cuántos minutos se ofrecen horas de cita
  margenMin: 0,               // tiempo extra entre dos pacientes del mismo profesional (preparar y desinfectar la cabina)
  antelacionMinMin: 120,      // no se reserva online para dentro de menos de X min
  duracionMaxAgenteMin: 120   // citas más largas: quedan como solicitud pendiente
};
const defaultStaff = () => SITE_DATA.TEAM.map((t) => ({ id: t.id, nombre: t.name, rol: t.role.es, cats: [...t.cats], libre: [...(t.libre || [])], activo: true }));

let db = null;
const newId = (p) => p + hex(4);
function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c; do { c = "NC-" + Array.from(rnd(4), (b) => A[b % A.length]).join(""); } while (db && db.citas.some((r) => r.codigo === c));
  return c;
}

// Duración, precio y categorías de una lista de tratamientos
function summarize(ids) {
  const l = (ids || []).map(svc).filter(Boolean);
  return { min: l.reduce((s, x) => s + x.min, 0), precio: l.reduce((s, x) => s + x.p, 0), desde: l.some((x) => x.desde),
    cats: [...new Set(l.map((x) => x.cat))], nombres: l.map((x) => x.n.es), consulta: l.some((x) => x.consulta) };
}

function seedCitas(d) {
  const today = nowLocal().date, now = toMin(nowLocal().time);
  const ts = new Date(Date.now() - 3 * 864e5).toISOString(); // fecha de alta antigua: no salen como "recientes" en el panel
  // Pacientes ficticios: cada cita de ejemplo es de una persona distinta
  const FIRST = ["Lucía", "Carmen", "Paula", "Javier", "Ana", "Marina", "Sofía", "Raquel", "Elena", "Daniel", "Irene", "Cristina", "Teresa", "Laura", "Marta", "Sara",
    "Clara", "Pablo", "Noelia", "Isabel", "Julia", "Andrés", "Patricia", "Inés", "Victoria", "Lorena", "Mónica", "Alicia", "Diego", "Eva"];
  const LAST = ["Fernández", "Ortiz", "Navarro", "Romero", "Beltrán", "López", "Herrera", "Muñoz", "Prieto", "Castro", "Molina", "Vega", "Iglesias", "Rubio", "Serrano",
    "Blanco", "Morales", "Cano", "Garrido", "Santos", "Medina", "Cortés", "Lorenzo", "Pardo"];
  const strip = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const patient = (k) => { const n = FIRST[k % FIRST.length], a = LAST[(k * 7 + Math.floor(k / FIRST.length)) % LAST.length];
    return [n + " " + a, "6" + String(10000000 + ((k * 7919 + 1234567) % 89999999)).padStart(8, "0"), k % 3 ? "" : strip(n) + "." + strip(a) + "@example.com"]; };
  const notes = { arrugas: "Primera vez con este tratamiento: quiere un resultado muy natural.", labios: "Solo hidratación, sin aumentar volumen.", "laser-piernas": "Sesión 4 del bono de 6.",
    "higiene-facial": "Es un regalo de cumpleaños.", "valoracion-medica": "Le interesan las manchas y la luminosidad.", criolipolisis: "Zona: abdomen.", "prp-capilar": "Sesión 2 de 4.",
    ojeras: "Viene recomendada por su hermana.", "laser-axilas": "Pregunta por el bono de 6 sesiones.", microneedling: "Marcas de acné en mejillas." };
  // [hora, tratamientos, origen, primera visita]
  const plan = [
    ["10:00", ["arrugas"], "agente", false], ["10:00", ["higiene-facial"], "formulario", true], ["10:00", ["laser-piernas"], "manual", false], ["10:00", ["presoterapia"], "agente", false],
    ["10:30", ["valoracion-medica"], "formulario", true], ["11:00", ["laser-axilas", "laser-ingles"], "agente", false], ["11:00", ["hidrodermoabrasion"], "agente", false],
    ["11:30", ["labios"], "formulario", false], ["11:30", ["drenaje"], "manual", false], ["12:00", ["presoterapia"], "manual", false], ["12:00", ["prp-capilar"], "agente", false],
    ["12:30", ["mesoterapia-facial"], "formulario", false], ["12:30", ["maderoterapia"], "agente", false], ["13:00", ["ipl-manchas"], "agente", true], ["13:00", ["peeling"], "formulario", false],
    ["13:00", ["revision"], "manual", false], ["13:30", ["radiofrecuencia-corporal"], "formulario", false], ["14:00", ["higiene-facial"], "agente", false], ["14:00", ["ojeras"], "formulario", false],
    ["15:00", ["laser-axilas"], "agente", true], ["15:00", ["valoracion-medica"], "agente", true], ["15:00", ["drenaje"], "formulario", false],
    ["16:00", ["criolipolisis"], "agente", true], ["16:00", ["arrugas"], "formulario", true], ["16:30", ["radiofrecuencia-facial"], "manual", false],
    ["17:00", ["laser-facial"], "formulario", false], ["17:00", ["valoracion-medica"], "agente", true], ["17:30", ["drenaje"], "agente", false], ["17:30", ["mesoterapia-capilar"], "formulario", false],
    ["18:00", ["ojeras"], "agente", false], ["18:00", ["higiene-facial"], "formulario", false], ["18:30", ["microneedling"], "formulario", false], ["18:30", ["laser-ingles"], "agente", false],
    ["19:00", ["laser-hombre"], "agente", false], ["19:00", ["presoterapia"], "manual", false], ["19:30", ["revision"], "manual", false], ["19:30", ["peeling"], "agente", false]
  ];
  const push = (o) => d.citas.push({ id: newId("c"), codigo: newCode(), elegido: false, email: "", primeraVisita: false, recordado: false, seguimiento: null,
    observaciones: "", notasInternas: "", creada: ts, actualizada: ts, ...o });
  let k = 0;
  for (let o = -6; o < 9; o++) {
    const date = addDays(today, o);
    if (!windowsFor(date).length) continue;
    plan.forEach(([hora, servicios, origen, primera], i) => {
      if ((((i * 7 + o * 3) % 5) + 5) % 5 >= 4) return;      // ~55 % de ocupación: deja huecos variados cada día
      const sum = summarize(servicios);
      if (!startTimes(date, sum.min, d.ajustes).includes(hora)) return;
      const a = assignStaff(d, date, hora, servicios, null);
      if (!a) return;
      const [nombre, telefono, email] = patient(k++);
      const end = toMin(hora) + sum.min, past = date < today || (date === today && end <= now);
      const estado = past ? ((i + o) % 13 === 5 ? "no_presentado" : "realizada") : date === today && toMin(hora) <= now ? "en_clinica" : "confirmada";
      push({ fecha: date, hora, servicios, duracion: sum.min, precio: sum.precio, desde: sum.desde, profesional: a.profesional, nombre, telefono, email,
        primeraVisita: primera, estado, recordado: o === 1 && i % 3 === 0, observaciones: (i + o) % 2 ? notes[servicios[0]] || "" : "",
        origen, canal: origen === "agente" ? ["web", "whatsapp", "telefono"][((i + o) % 3 + 3) % 3] : origen === "formulario" ? "formulario" : null });
    });
  }
  // Tratamientos ya hechos a los que les toca revisión o la siguiente sesión (lista "Seguimientos" del panel)
  const done = [[15, "arrugas", "Beatriz Sanz", "651234987"], [14, "labios", "Nerea Gómez", "652345198"], [40, "laser-piernas", "Silvia Ramos", "653456219"],
    [44, "laser-axilas", "Alba Pascual", "654567320"], [20, "mesoterapia-facial", "Rocío Delgado", "655678431"], [28, "prp-capilar", "Tomás Aguilar", "656789542"]];
  for (const [ago, id, nombre, telefono] of done) {
    let fecha = addDays(today, -ago);
    while (!windowsFor(fecha).length) fecha = addDays(fecha, -1);
    const sum = summarize([id]), a = assignStaff(d, fecha, "11:00", [id], null) || { profesional: d.profesionales.find((p) => canDo(p, sum.cats))?.id || null };
    push({ fecha, hora: "11:00", servicios: [id], duracion: sum.min, precio: sum.precio, desde: sum.desde, profesional: a.profesional, nombre, telefono,
      estado: "realizada", origen: "formulario", canal: "formulario" });
  }
  // Dos solicitudes pendientes de valoración (tratamientos que no se confirman solos)
  const pend = (dias, hora, servicios, nombre, telefono, observaciones, canal) => {
    let fecha = addDays(today, dias); while (!windowsFor(fecha).length) fecha = addDays(fecha, 1);
    const sum = summarize(servicios);
    push({ fecha, hora, servicios, duracion: sum.min, precio: sum.precio, desde: true, profesional: null, nombre, telefono, primeraVisita: true,
      estado: "pendiente", observaciones, origen: canal === "formulario" ? "formulario" : "agente", canal });
  };
  pend(3, "17:00", ["hilos"], "Pilar Domínguez", "634112233", "Le preocupa la flacidez del óvalo. Prefiere por la tarde.", "whatsapp");
  pend(5, "11:00", ["rinomodelacion"], "Andrea Lozano", "645223344", "Quiere saber si es candidata. Tiene fotos de referencia.", "formulario");
}

function load() {
  if (db) return db;
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); db = raw && raw.dia === nowLocal().date ? raw.db : null; }
  catch { db = null; }
  if (!db || !Array.isArray(db.citas) || !Array.isArray(db.profesionales)) resetDemo();
  db.ajustes = { ...DEFAULT_SETTINGS, ...(db.ajustes || {}) };
  return db;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ dia: nowLocal().date, db })); } catch (e) { /* sin espacio: la demo sigue en memoria */ } }
function resetDemo() {
  db = { profesionales: defaultStaff(), ajustes: { ...DEFAULT_SETTINGS }, citas: [] };
  seedCitas(db);
  save();
  return db;
}

/* ---------- Horarios y disponibilidad ---------- */
const ACTIVE = ["confirmada", "en_clinica", "pendiente"]; // citas vivas: ocupan al profesional
const DONE = ["realizada"];                               // tratamiento hecho

// Horas en las que puede empezar una cita de "dur" minutos (debe acabar dentro de la misma franja)
function startTimes(date, dur = 0, s = load().ajustes) {
  const out = [];
  for (const w of windowsFor(date)) {
    const [a, b] = parseWin(w);
    for (let t = a; t + Math.max(dur, s.intervaloMin) <= b && t < 1440; t += s.intervaloMin) out.push(toHHMM(t));
  }
  return out;
}

const staffById = (d, id) => d.profesionales.find((p) => p.id === id);
const staffName = (id, d = load()) => staffById(d, id)?.nombre || null;
// Encuentra un profesional por id, nombre completo o solo el nombre ("Nuria", "Salas", "doctora Salas")
function findStaff(q, d = load()) {
  const n = norm(q).replace(/^(la |el )?(dra\.?|dr\.?|doctora|doctor)\s+/, ""); if (!n) return null;
  const words = (p) => norm(p.nombre).replace(/^(dra|dr)\.?\s+/, "").split(/\s+/);
  return d.profesionales.find((p) => p.id === n || norm(p.nombre) === norm(q)) || d.profesionales.find((p) => words(p).join(" ") === n) ||
    d.profesionales.find((p) => words(p).includes(n.split(" ")[0])) || null;
}
const canDo = (p, cats, date) => p.activo && p.cats.length > 0 && !(date && p.libre.includes(weekday(date))) && cats.every((c) => p.cats.includes(c));

// ¿Está libre el profesional de start a start+dur, respetando el margen entre pacientes?
function staffFree(d, staffId, date, start, dur, excludeId) {
  const m = d.ajustes.margenMin, end = start + dur;
  return !d.citas.some((r) => r.id !== excludeId && r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado)) &&
    start < toMin(r.hora) + r.duracion + m && toMin(r.hora) < end + m);
}
const bookedMinutes = (d, staffId, date) => d.citas.filter((r) => r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado))).reduce((s, r) => s + r.duracion, 0);

// Elige profesional: el pedido si puede, o el que esté libre, haga esos tratamientos y tenga menos carga ese día
function assignStaff(d, date, time, ids, prefer, excludeId, dur) {
  const sum = summarize(ids), min = dur || sum.min, start = toMin(time);
  const list = d.profesionales.filter((p) => (!prefer || p.id === prefer) && canDo(p, sum.cats, date) && staffFree(d, p.id, date, start, min, excludeId));
  if (!list.length) return null;
  list.sort((a, b) => bookedMinutes(d, a.id, date) - bookedMinutes(d, b.id, date));
  return { profesional: list[0].id, nombre: list[0].nombre, duracion: min, precio: sum.precio, desde: sum.desde };
}

// Comprueba si se puede dar una cita. Devuelve { ok, motivo?, asignacion? }
function checkSlot(date, time, ids, prefer, { excludeId, ignoreRules, dur } = {}) {
  const d = load(), s = d.ajustes, now = nowLocal();
  if (!isDate(date)) return { ok: false, motivo: "fecha_invalida" };
  if (!isTime(time)) return { ok: false, motivo: "hora_invalida" };
  if (!Array.isArray(ids) || !ids.length || ids.some((id) => !svc(id))) return { ok: false, motivo: "servicio_inexistente" };
  if (ids.some((id) => svc(id).reservable === false)) return { ok: false, motivo: "servicio_no_reservable" };
  const sum = summarize(ids), min = dur || sum.min;
  if (!ignoreRules) {
    if (date < now.date || (date === now.date && toMin(time) < toMin(now.time) + s.antelacionMinMin)) return { ok: false, motivo: "fecha_pasada_o_muy_proxima" };
    if (date > addDays(now.date, 60)) return { ok: false, motivo: "demasiado_lejos" };
    if (!windowsFor(date).length) return { ok: false, motivo: "cerrado_ese_dia" };
    if (!startTimes(date, min).includes(time)) return { ok: false, motivo: "hora_fuera_de_horario" };
  }
  if (prefer) {
    const p = staffById(d, prefer);
    if (!p || !p.activo || !p.cats.length) return { ok: false, motivo: "profesional_inexistente" };
    if (!sum.cats.every((c) => p.cats.includes(c))) return { ok: false, motivo: "profesional_no_hace_servicio" };
    if (p.libre.includes(weekday(date))) return { ok: false, motivo: "profesional_libra_ese_dia" };
  }
  const a = assignStaff(d, date, time, ids, prefer, excludeId, min);
  if (a) return { ok: true, asignacion: a };
  if (!d.profesionales.some((p) => canDo(p, sum.cats))) return { ok: false, motivo: "nadie_hace_servicio" };
  return { ok: false, motivo: prefer ? "profesional_ocupado" : "sin_hueco" };
}

// Horas libres de un día (para ofrecer alternativas y para el formulario)
function freeTimes(date, ids, prefer, excludeId) {
  const min = summarize(ids).min;
  return startTimes(date, min).filter((t) => checkSlot(date, t, ids, prefer, { excludeId }).ok);
}
// Próximos días con hueco (fecha y primeras horas libres)
function nextDays(fromDate, ids, prefer, n = 3, excludeId) {
  const out = [];
  for (let i = 0; i < 30 && out.length < n; i++) {
    const f = addDays(fromDate, i), l = windowsFor(f).length ? freeTimes(f, ids, prefer, excludeId) : [];
    if (l.length) out.push({ fecha: f, dia: fmtDate(f), primeras: l.slice(0, 4), total: l.length });
  }
  return out;
}

/* ---------- Operaciones sobre citas ---------- */
const bool = (v) => v === true || v === "true" || v === 1 || v === "1" || v === "si";
function createCita(data) {
  const d = load(), ts = new Date().toISOString(), sum = summarize(data.servicios);
  const r = { id: newId("c"), codigo: newCode(), fecha: data.fecha, hora: data.hora, servicios: [...data.servicios], duracion: +data.duracion || sum.min, precio: sum.precio, desde: sum.desde,
    profesional: data.profesional || null, elegido: !!data.elegido, nombre: String(data.nombre || "").trim(), telefono: String(data.telefono || "").trim(),
    email: String(data.email || "").trim(), primeraVisita: data.primeraVisita == null ? null : bool(data.primeraVisita), recordado: false, seguimiento: null,
    estado: data.estado || "confirmada", observaciones: String(data.observaciones || "").trim().slice(0, 600), notasInternas: String(data.notasInternas || "").trim(),
    origen: data.origen || "manual", canal: data.canal || null, creada: ts, actualizada: ts };
  d.citas.push(r); save();
  return r;
}
function updateCita(id, changes) {
  const d = load(), r = d.citas.find((x) => x.id === id);
  if (!r) return null;
  for (const k of ["fecha", "hora", "servicios", "duracion", "profesional", "elegido", "nombre", "telefono", "email", "estado", "observaciones", "notasInternas", "seguimiento"]) if (changes[k] !== undefined) r[k] = changes[k];
  for (const k of ["primeraVisita", "recordado"]) if (changes[k] !== undefined) r[k] = changes[k] === null ? null : bool(changes[k]);
  if (changes.servicios) { const sum = summarize(r.servicios); r.precio = sum.precio; r.desde = sum.desde; if (changes.duracion === undefined) r.duracion = sum.min; }
  r.duracion = +r.duracion; r.actualizada = new Date().toISOString(); save();
  return r;
}

// Busca citas futuras activas por nombre o por teléfono (sin distinguir mayúsculas, acentos ni espacios).
const normName = (x) => norm(x).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter(Boolean);
function findCitas(q, fecha, hora) {
  const words = normName(q).filter((w) => !/^\d+$/.test(w)), tel = normPhone(q), today = nowLocal().date;
  if (!words.length && tel.length < 9) return [];
  return load().citas.filter((r) => {
    if (r.fecha < today || !ACTIVE.includes(r.estado)) return false;
    if (fecha && r.fecha !== fecha) return false;
    if (hora && r.hora !== hora) return false;
    if (tel.length === 9 && normPhone(r.telefono) === tel) return true;
    if (!words.length) return false;
    const n = normName(r.nombre);
    return words.every((w) => n.includes(w)) || n.every((w) => words.includes(w));
  }).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

/* ---------- Seguimientos: revisiones y siguientes sesiones que tocan (ventana de ±7 días) ---------- */
function seguimientos(d = load(), today = nowLocal().date) {
  const futuras = new Set(d.citas.filter((r) => r.fecha >= today && ACTIVE.includes(r.estado)).map((r) => normPhone(r.telefono)));
  const out = [];
  for (const r of d.citas) {
    if (r.estado !== "realizada" || r.seguimiento === "hecho" || futuras.has(normPhone(r.telefono))) continue;
    // la pauta más corta de los tratamientos de esa cita
    let best = null;
    for (const id of r.servicios) {
      const s = svc(id); if (!s) continue;
      for (const [tipo, dias] of [["revision", s.revision], ["sesion", s.sesion]]) if (dias && (!best || dias < best.dias)) best = { tipo, dias, servicio: s.n.es, id };
    }
    if (!best) continue;
    const vence = addDays(r.fecha, best.dias), faltan = daysBetween(today, vence);
    if (faltan < -7 || faltan > 7) continue;
    // si ya volvió después (otra cita realizada de ese paciente con el mismo tratamiento), no hace falta
    if (d.citas.some((x) => x.id !== r.id && x.estado === "realizada" && x.fecha > r.fecha && normPhone(x.telefono) === normPhone(r.telefono) && x.servicios.includes(best.id))) continue;
    out.push({ id: r.id, nombre: r.nombre, telefono: r.telefono, fecha: r.fecha, tipo: best.tipo, servicio: best.servicio, servicioId: best.id, vence, faltan, enviado: r.seguimiento === "enviado", profesional: r.profesional });
  }
  return out.sort((a, b) => a.faltan - b.faltan);
}

// Reglas de identificación: nombre + al menos un apellido y teléfono de 9 dígitos o más
function validName(n) { return String(n || "").trim().split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length >= 2; }
function validPhone(t) { return String(t || "").replace(/\D/g, "").length >= 9; }
const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
const ID_ERROR = "Para la cita hacen falta nombre y al menos un apellido y un teléfono de contacto (9 dígitos o más). Pídeselos al paciente.";

  var S = { TZ, loadSite, SITE_DATA, SERVICE_LIST, BOOKABLE, svc, toMin, toHHMM, isDate, isTime, nowLocal, addDays, daysBetween, weekday, fmtDate, normPhone, windowsFor, nextOpenDay, newId, summarize, load, save, resetDemo, ACTIVE, DONE, startTimes, staffName, findStaff, canDo, bookedMinutes, assignStaff, checkSlot, freeTimes, nextDays, createCita, updateCita, findCitas, seguimientos, validName, validPhone, validEmail, ID_ERROR };

  /* ===== agent.mjs (formato público de una cita) ===== */
  const publicCita = (r) => ({ fecha: r.fecha, dia: S.fmtDate(r.fecha), hora: r.hora, hasta: S.toHHMM(S.toMin(r.hora) + r.duracion),
  servicios: S.summarize(r.servicios).nombres, duracionMin: r.duracion, precio: r.precio === 0 ? "gratis" : (r.desde ? "desde " : "") + r.precio + " €",
  profesional: S.staffName(r.profesional) || "por asignar", nombre: r.nombre, primeraVisita: r.primeraVisita, estado: r.estado, observaciones: r.observaciones });

  /* ===== server/server.mjs (validación y rutas) ===== */
  var PIN = "1234";
  var overLimit = function () { return false; };
  var clientIp = function () { return "demo"; };
  var pinEq = function (a, b) { return String(a || "") === String(b); };
  var CHAT_PER_IP = 0, CHAT_PER_DAY = 0, FORM_PER_IP = 0, FORM_PER_DAY = 0;
  var send = function (res, code, obj) { res.code = code; res.obj = obj; return true; };
  var body = function (req) { return Promise.resolve(req.json || {}); };
/* ---------- Validación de citas manuales ---------- */
const ESTADOS = ["confirmada", "pendiente", "en_clinica", "realizada", "cancelada", "no_presentado"];
const INACTIVE = ["cancelada", "no_presentado", "realizada"];
function validateCita(b, partial) {
  const e = [];
  if (b.email !== undefined && !S.validEmail(b.email)) e.push("email");
  if ((!partial || b.fecha !== undefined) && !S.isDate(b.fecha)) e.push("fecha");
  if ((!partial || b.hora !== undefined) && !S.isTime(b.hora)) e.push("hora");
  if ((!partial || b.servicios !== undefined) && (!Array.isArray(b.servicios) || !b.servicios.length || b.servicios.some((id) => !S.svc(id)))) e.push("servicios");
  if (b.duracion != null && !(+b.duracion >= 5 && +b.duracion <= 600)) e.push("duración (5–600 min)");
  if ((!partial || b.nombre !== undefined) && !S.validName(b.nombre)) e.push("nombre y al menos un apellido");
  if ((!partial || b.telefono !== undefined) && !S.validPhone(b.telefono)) e.push("teléfono (9 dígitos o más)");
  if (b.estado !== undefined && !ESTADOS.includes(b.estado)) e.push("estado");
  if (b.seguimiento !== undefined && ![null, "enviado", "hecho"].includes(b.seguimiento)) e.push("seguimiento");
  if (b.profesional != null && b.profesional !== "auto" && !S.load().profesionales.some((p) => p.id === b.profesional)) e.push("profesional");
  return e;
}

// Resuelve el profesional de una cita manual. Devuelve { profesional } o { error, code } (409, se puede forzar)
function resolveStaff(b, excludeId) {
  const d = S.load(), dur = +b.duracion || S.summarize(b.servicios).min;
  if (INACTIVE.includes(b.estado)) return { profesional: b.profesional && b.profesional !== "auto" ? b.profesional : null };
  if (b.profesional && b.profesional !== "auto") {
    // profesional elegido a mano: avisar si está ocupado, libra o no hace el servicio
    const p = d.profesionales.find((x) => x.id === b.profesional), t = S.toMin(b.hora), warn = [];
    const clash = d.citas.filter((r) => r.id !== excludeId && r.fecha === b.fecha && r.profesional === p.id && S.ACTIVE.includes(r.estado) &&
      t < S.toMin(r.hora) + r.duracion + d.ajustes.margenMin && S.toMin(r.hora) < t + dur + d.ajustes.margenMin);
    if (clash.length) warn.push(`${p.nombre} ya tiene cita: ` + clash.map((r) => `${r.hora} ${r.nombre}`).join("; ") + ".");
    if (p.libre.includes(S.weekday(b.fecha))) warn.push(`${p.nombre} libra ese día.`);
    if (!p.activo) warn.push(`${p.nombre} está desactivado/a.`);
    const cats = S.summarize(b.servicios).cats.filter((c) => !p.cats.includes(c));
    if (cats.length) warn.push(`${p.nombre} no tiene marcada la especialidad: ${cats.join(", ")}.`);
    if (warn.length && !b.forzar) return { error: warn.join(" "), code: "conflicto" };
    return { profesional: p.id };
  }
  if (b.estado === "pendiente") return { profesional: null };
  const a = S.assignStaff(d, b.fecha, b.hora, b.servicios, null, excludeId, dur);
  if (a) return { profesional: a.profesional };
  if (!b.forzar) return { error: `Nadie del equipo que haga esos servicios está libre a las ${b.hora}. Puedes elegir a alguien a mano o guardarla sin asignar.`, code: "sin_profesional" };
  return { profesional: null };
}
function hoursWarning(b) {
  if (b.forzar) return null;
  const dur = +b.duracion || S.summarize(b.servicios).min;
  if (!S.windowsFor(b.fecha).length) return "Ese día la clínica está cerrada.";
  if (!S.startTimes(b.fecha, dur).includes(b.hora)) return `A las ${b.hora} esa cita (${dur} min) queda fuera del horario de ese día (${S.windowsFor(b.fecha).join(", ")}).`;
  return null;
}

/* ---------- API ---------- */
const huecosCache = { t: 0, v: null };

async function api(req, res, url) {
  const p = url.pathname, m = req.method;

  if (p === "/api/chat" && m === "POST") { const b = await body(req); return send(res, 200, demoChat(String(b.mensaje || ""))); }

  // Público: próximo hueco libre para una valoración (lo muestra la portada). Se cachea 60 s.
  if (p === "/api/huecos" && m === "GET") {
    if (Date.now() - huecosCache.t > 60e3) {
      const days = S.nextDays(S.nowLocal().date, ["valoracion-medica"], null, 1);
      huecosCache.v = days.length ? { fecha: days[0].fecha, hora: days[0].primeras[0], hoy: days[0].fecha === S.nowLocal().date } : null;
      huecosCache.t = Date.now();
    }
    return send(res, 200, { proximo: huecosCache.v });
  }

  /* ----- Formulario de cita (público, sin IA) ----- */
  const parseSvc = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 8);
  const formPrefer = (q) => { if (!q || q === "auto") return null; const s = S.load().profesionales.find((x) => x.id === q && x.activo && x.cats.length); return s ? s.id : undefined; };

  // Días de las próximas 3 semanas con nº de horas libres para esos servicios
  if (p === "/api/dias" && m === "GET") {
    if (overLimit("dias:" + clientIp(req), 120, 600e3, true)) return send(res, 429, { error: "Demasiadas consultas. Espera un momento." });
    const ids = parseSvc(url.searchParams.get("servicios")), prefer = formPrefer(url.searchParams.get("profesional"));
    if (!ids.length || ids.some((id) => !S.svc(id) || S.svc(id).reservable === false) || prefer === undefined) return send(res, 400, { error: "Datos no válidos (tratamientos o profesional)" });
    const sum = S.summarize(ids), consulta = sum.consulta || sum.min > S.load().ajustes.duracionMaxAgenteMin, today = S.nowLocal().date;
    const dias = Array.from({ length: 21 }, (_, i) => {
      const f = S.addDays(today, i), abierto = S.windowsFor(f).length > 0;
      // solicitudes de valoración: basta con que la clínica abra (la clínica llama para confirmar)
      const libres = !abierto ? 0 : consulta ? (i === 0 ? 0 : 1) : S.freeTimes(f, ids, prefer).length;
      return { fecha: f, abierto, libres };
    });
    return send(res, 200, { duracion: sum.min, precio: sum.precio, desde: sum.desde, consulta, dias });
  }
  // Horas libres de un día
  if (p === "/api/disponibilidad" && m === "GET") {
    if (overLimit("dias:" + clientIp(req), 120, 600e3, true)) return send(res, 429, { error: "Demasiadas consultas. Espera un momento." });
    const ids = parseSvc(url.searchParams.get("servicios")), fecha = url.searchParams.get("fecha"), prefer = formPrefer(url.searchParams.get("profesional"));
    if (!ids.length || ids.some((id) => !S.svc(id) || S.svc(id).reservable === false) || !S.isDate(fecha) || prefer === undefined) return send(res, 400, { error: "Datos no válidos" });
    const sum = S.summarize(ids), consulta = sum.consulta || sum.min > S.load().ajustes.duracionMaxAgenteMin;
    const horas = !S.windowsFor(fecha).length ? [] : consulta ? S.startTimes(fecha, 0).filter((h) => S.toMin(h) < 12 * 60 || (S.toMin(h) >= 15 * 60 && S.toMin(h) < 18 * 60)).filter((_, i) => i % 2 === 0) : S.freeTimes(fecha, ids, prefer);
    return send(res, 200, { fecha, dia: S.fmtDate(fecha), cerrado: !S.windowsFor(fecha).length, consulta, duracion: sum.min, horas });
  }
  // Crear una cita desde el formulario
  if (p === "/api/citas" && m === "POST") {
    const ip = clientIp(req);
    if (overLimit("form:" + ip, FORM_PER_IP, 3600e3)) return send(res, 429, { error: "Has enviado varias solicitudes seguidas. Si necesitas algo más, llámanos al " + S.SITE_DATA.SITE.phoneDisplay + "." });
    if (overLimit("form:total", FORM_PER_DAY, 86400e3)) return send(res, 429, { error: "Ahora mismo no podemos recibir más citas online. Llámanos al " + S.SITE_DATA.SITE.phoneDisplay + "." });
    const b = await body(req);
    if (b.web) return send(res, 200, { ok: true }); // campo trampa para robots: se ignora sin avisar
    const ids = Array.isArray(b.servicios) ? b.servicios.slice(0, 8) : [];
    const errs = validateCita({ ...b, servicios: ids }).filter((x) => x !== "estado");
    if (!b.acepto) errs.push("aceptar la política de privacidad");
    if (ids.some((id) => S.svc(id)?.reservable === false)) errs.push("servicios");
    const prefer = formPrefer(b.profesional);
    if (prefer === undefined) errs.push("profesional");
    if (errs.length) return send(res, 400, { error: "Revisa: " + errs.join(", ") + "." });
    const sum = S.summarize(ids), consulta = sum.consulta || sum.min > S.load().ajustes.duracionMaxAgenteMin;
    const datos = { fecha: b.fecha, hora: b.hora, servicios: ids, nombre: b.nombre, telefono: b.telefono, email: b.email, primeraVisita: b.primeraVisita,
      observaciones: b.observaciones, origen: "formulario", canal: "formulario" };
    let r;
    if (consulta) {
      if (!S.windowsFor(b.fecha).length || b.fecha <= S.nowLocal().date) return send(res, 409, { error: "Elige un día en el que la clínica esté abierta, a partir de mañana." });
      r = S.createCita({ ...datos, estado: "pendiente", profesional: null });
    } else {
      const c = S.checkSlot(b.fecha, b.hora, ids, prefer);
      if (!c.ok) return send(res, 409, { error: c.motivo === "sin_hueco" || c.motivo === "profesional_ocupado" ? "Ese hueco se acaba de ocupar. Elige otra hora, por favor." : "Esa hora ya no está disponible. Elige otra, por favor.", code: c.motivo });
      r = S.createCita({ ...datos, profesional: c.asignacion.profesional, elegido: !!prefer });
    }
    overLimit("form:" + ip, FORM_PER_IP, 3600e3, true); overLimit("form:total", FORM_PER_DAY, 86400e3, true);
    console.log(`formulario: ${r.estado === "pendiente" ? "solicitud de valoración" : "cita"} ${r.fecha} ${r.hora} · ${S.summarize(r.servicios).nombres.join(" + ")}`);
    return send(res, 201, { ok: true, pendiente: r.estado === "pendiente", cita: publicCita(r) });
  }

  if (!p.startsWith("/api/panel/")) return send(res, 404, { error: "No existe" });
  const ipKey = "pin:" + clientIp(req);
  if (overLimit(ipKey, 8, 15 * 60e3)) return send(res, 429, { error: "Demasiados intentos con PIN incorrecto. Espera 15 minutos." });
  if (!pinEq(req.headers["x-panel-pin"], PIN)) { overLimit(ipKey, 8, 15 * 60e3, true); return send(res, 401, { error: "PIN incorrecto" }); }
  const d = S.load(), r = p.slice("/api/panel/".length).split("/");

  if (r[0] === "login") return send(res, 200, { ok: true });

  if (r[0] === "estado" && m === "GET") {
    const today = S.nowLocal().date;
    // sin fecha: hoy, o el próximo día que abre si hoy está cerrado
    let fecha = S.isDate(url.searchParams.get("fecha")) ? url.searchParams.get("fecha") : today;
    if (!url.searchParams.get("fecha")) for (let i = 0; i < 7 && !S.windowsFor(fecha).length; i++) fecha = S.addDays(fecha, 1);
    const live = (x) => S.ACTIVE.includes(x.estado) || S.DONE.includes(x.estado);
    return send(res, 200, {
      hoy: today, ahora: S.nowLocal().time, fecha, dia: S.fmtDate(fecha), franjas: S.windowsFor(fecha), horas: S.startTimes(fecha, 0),
      profesionales: d.profesionales, ajustes: d.ajustes,
      citas: d.citas.filter((x) => x.fecha === fecha).sort((a, b) => a.hora.localeCompare(b.hora)),
      recientes: d.citas.filter((x) => Date.now() - Date.parse(x.actualizada) < 15 * 60e3).map((x) => ({ id: x.id, actualizada: x.actualizada, creada: x.creada, origen: x.origen, canal: x.canal, nombre: x.nombre, fecha: x.fecha, hora: x.hora, servicios: x.servicios, telefono: x.telefono, estado: x.estado })),
      pendientes: d.citas.filter((x) => x.estado === "pendiente" && x.fecha >= today).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)),
      // semana (lunes a domingo) del día que se está viendo
      proximos: Array.from({ length: 7 }, (_, i) => { const f = S.addDays(S.addDays(fecha, -((S.weekday(fecha) + 6) % 7)), i); const l = d.citas.filter((x) => x.fecha === f && live(x) && x.estado !== "pendiente");
        return { fecha: f, citas: l.length, importe: l.reduce((s, x) => s + x.precio, 0), cerrado: !S.windowsFor(f).length }; }),
      // recordatorios: pacientes con cita confirmada el próximo día de apertura
      recordatorios: (() => { const f = S.nextOpenDay(today); return { fecha: f, citas: d.citas.filter((x) => x.fecha === f && x.estado === "confirmada").sort((a, b) => a.hora.localeCompare(b.hora)) }; })(),
      // seguimientos: revisiones y siguientes sesiones que tocan esta semana (pacientes sin cita futura)
      seguimientos: S.seguimientos(d, today)
    });
  }

  if (r[0] === "sugerir" && m === "POST") {
    const b = await body(req);
    if (!S.isDate(b.fecha) || !S.isTime(b.hora) || !Array.isArray(b.servicios) || !b.servicios.length) return send(res, 400, { error: "Datos incompletos" });
    const dur = +b.duracion || S.summarize(b.servicios).min;
    const a = S.assignStaff(d, b.fecha, b.hora, b.servicios, null, b.excluir, dur);
    // quién está libre a esa hora (para marcar en el formulario)
    const libres = d.profesionales.filter((x) => S.assignStaff(d, b.fecha, b.hora, b.servicios, x.id, b.excluir, dur)).map((x) => x.id);
    return send(res, 200, { asignacion: a, libres, duracion: dur, fin: S.toHHMM(S.toMin(b.hora) + dur) });
  }

  if (r[0] === "citas") {
    if (m === "POST" && !r[1]) {
      const b = await body(req), errs = validateCita(b);
      if (errs.length) return send(res, 400, { error: "Revisa: " + errs.join(", ") });
      const hw = hoursWarning(b); if (hw) return send(res, 409, { error: hw, code: "fuera_horario" });
      const t = resolveStaff(b); if (t.error) return send(res, 409, t);
      return send(res, 201, S.createCita({ ...b, profesional: t.profesional, elegido: !!(b.profesional && b.profesional !== "auto"), origen: "manual" }));
    }
    const cur = d.citas.find((x) => x.id === r[1]);
    if (!cur) return send(res, 404, { error: "Cita no encontrada" });
    if (m === "PUT") {
      const b = await body(req), errs = validateCita(b, true);
      if (errs.length) return send(res, 400, { error: "Revisa: " + errs.join(", ") });
      const merged = { ...cur, ...b };
      const moved = ["fecha", "hora", "servicios", "duracion", "profesional", "estado"].some((k) => b[k] !== undefined && JSON.stringify(b[k]) !== JSON.stringify(cur[k]));
      const ch = { ...b }; delete ch.forzar;
      if (moved) {
        if (merged.fecha !== cur.fecha || merged.hora !== cur.hora || merged.duracion !== cur.duracion) { const hw = hoursWarning(merged); if (hw) return send(res, 409, { error: hw, code: "fuera_horario" }); }
        // "auto" = reasignar; si no se envía profesional se comprueba el actual
        const t = resolveStaff({ ...merged, profesional: b.profesional === "auto" ? null : merged.profesional }, cur.id);
        if (t.error) return send(res, 409, t);
        ch.profesional = t.profesional;
        if (b.profesional !== undefined) ch.elegido = b.profesional !== "auto";
      }
      return send(res, 200, S.updateCita(cur.id, ch));
    }
    if (m === "DELETE") { d.citas = d.citas.filter((x) => x.id !== cur.id); S.save(); return send(res, 200, { ok: true }); }
  }

  if (r[0] === "profesionales") {
    const cats = S.SITE_DATA.SERVICES.map((c) => c.id);
    const clean = (b, base = {}) => ({ ...base, nombre: String(b.nombre ?? base.nombre ?? "").trim().slice(0, 60), rol: String(b.rol ?? base.rol ?? "").trim().slice(0, 60),
      cats: (Array.isArray(b.cats) ? b.cats : base.cats || []).filter((c) => cats.includes(c)),
      libre: (Array.isArray(b.libre) ? b.libre : base.libre || []).map(Number).filter((x) => x >= 0 && x <= 6), activo: b.activo ?? base.activo ?? true });
    if (m === "POST" && !r[1]) {
      const b = await body(req), t = clean(b);
      if (!t.nombre) return send(res, 400, { error: "El nombre es obligatorio" });
      if (d.profesionales.some((x) => x.nombre.toLowerCase() === t.nombre.toLowerCase())) return send(res, 409, { error: "Ya hay alguien con ese nombre" });
      const nt = { id: S.newId("p"), ...t }; d.profesionales.push(nt); S.save(); return send(res, 201, nt);
    }
    const t = d.profesionales.find((x) => x.id === r[1]);
    if (!t) return send(res, 404, { error: "Profesional no encontrado" });
    if (m === "PUT") {
      const b = await body(req), n = clean(b, t);
      if (!n.nombre) return send(res, 400, { error: "El nombre es obligatorio" });
      if (d.profesionales.some((x) => x.id !== t.id && x.nombre.toLowerCase() === n.nombre.toLowerCase())) return send(res, 409, { error: "Ya hay alguien con ese nombre" });
      Object.assign(t, n); S.save(); return send(res, 200, t);
    }
    if (m === "DELETE") {
      const today = S.nowLocal().date;
      const fut = d.citas.filter((x) => x.fecha >= today && S.ACTIVE.includes(x.estado) && x.profesional === t.id);
      if (fut.length) return send(res, 409, { error: `${t.nombre} tiene ${fut.length} cita(s) futuras. Reasígnalas o desactívale en vez de borrar.` });
      d.profesionales = d.profesionales.filter((x) => x.id !== t.id); S.save(); return send(res, 200, { ok: true });
    }
  }

  if (r[0] === "ajustes" && m === "PUT") {
    const b = await body(req), a = d.ajustes;
    for (const [k, lo, hi] of [["intervaloMin", 5, 60], ["margenMin", 0, 60], ["antelacionMinMin", 0, 1440], ["duracionMaxAgenteMin", 30, 600]])
      if (b[k] !== undefined) { const v = parseInt(b[k], 10); if (isNaN(v) || v < lo || v > hi) return send(res, 400, { error: `${k} debe estar entre ${lo} y ${hi}` }); a[k] = v; }
    S.save(); return send(res, 200, a);
  }

  if (r[0] === "reset-demo" && m === "POST") { S.resetDemo(); return send(res, 200, { ok: true }); }

  return send(res, 404, { error: "No existe" });
}



  /* ===== Asistente guiado de la demo ===== */
  var nrm = function (x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var KW = [["arrug|frente|entrecejo|patas de gallo|botox|wrinkle|forehead", "arrugas"], ["labio|lip", "labios"], ["ojera|dark circle|under.?eye", "ojeras"],
    ["higiene|limpieza|facial clean", "higiene-facial"], ["peeling", "peeling"], ["mancha|ipl|spot", "ipl-manchas"], ["acne|cicatri|microneedl", "microneedling"],
    ["axila|underarm", "laser-axilas"], ["ingle|bikini", "laser-ingles"], ["pierna|leg", "laser-piernas"], ["laser|depila|hair removal", "laser-piernas"],
    ["grasa|criolip|abdomen|michelin|fat", "criolipolisis"], ["celulit|maderoter", "maderoterapia"], ["presoter|piernas cansadas|retenci", "presoterapia"],
    ["caida|pelo|capilar|alopec|prp", "prp-capilar"], ["flacid|hilo|ovalo|sagging", "hilos"], ["nariz|rino|nose", "rinomodelacion"], ["valoracion|consulta|asesor|no se que|assessment", "valoracion-medica"]];
  function demoChat(msg) {
    var en = document.documentElement.lang === "en", t = nrm(msg), tr = function (es, e) { return en ? e : es; };
    var tail = tr("\n\n(Demo sin servidor: aquí el asistente informa con datos reales de la agenda. En la versión instalada, con IA, también reserva, cambia y cancela citas por ti en la web, WhatsApp y por teléfono. Para reservar ahora usa la pestaña «Formulario».)",
      "\n\n(Server-less demo: here the assistant answers with real agenda data. In the installed AI version it also books, changes and cancels appointments for you on the web, WhatsApp and by phone. To book now, use the 'Form' tab.)");
    if (/cancel|cambiar|mover|anular|change|resched/.test(t))
      return { texto: tr("Para cambiar o cancelar una cita, el asistente la busca por tu nombre o teléfono y te ofrece otros huecos libres al momento. En esta demo puedes probarlo desde el panel de la clínica (PIN 1234).", "To change or cancel, the assistant finds your booking by name or phone and offers other free slots instantly. In this demo you can try it from the clinic panel (PIN 1234).") + tail };
    var hit = KW.find(function (k) { return new RegExp(k[0]).test(t); }), sv = hit && S.svc(hit[1]);
    if (!sv) return { texto: tr("¡Hola! Cuéntame qué te gustaría mejorar (arrugas, labios, manchas, depilación láser, grasa localizada, caída del pelo…) y te digo el tratamiento, el precio y el primer hueco libre. Si no lo tienes claro, la valoración médica es gratuita.",
      "Hi! Tell me what you'd like to improve (lines, lips, spots, laser hair removal, stubborn fat, hair loss…) and I'll tell you the treatment, the price and the first free slot. If you're not sure, the medical assessment is free.") + tail };
    var price = sv.p === 0 ? tr("gratis", "free") : (sv.desde ? tr("desde ", "from ") : "") + sv.p + " €";
    var info = (en ? sv.n.en : sv.n.es) + ": " + price + " · " + sv.min + " min. " + (en ? sv.d.en : sv.d.es);
    if (sv.consulta) return { texto: info + "\n\n" + tr("Este tratamiento necesita una valoración médica previa (gratuita): eliges día y hora en el formulario y la clínica te llama para confirmarla.", "This treatment needs a prior medical assessment (free): pick a day and time in the form and the clinic will call you to confirm.") + tail };
    var days = S.nextDays(S.nowLocal().date, [sv.id], null, 2);
    var slots = days.map(function (d) { return S.fmtDate(d.fecha) + ": " + d.primeras.slice(0, 3).join(", "); }).join(" · ");
    return { texto: info + "\n\n" + (slots ? tr("Primeros huecos libres — ", "First free slots — ") + slots + "." : tr("Ahora mismo no veo huecos en los próximos días: llama a la clínica y te buscan uno.", "No free slots in the next few days: call the clinic and they'll find you one.")) + tail };
  }

  /* ===== Interceptor de fetch ===== */
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var u = new URL(typeof input === "string" ? input : input.url, location.href);
    if (u.pathname.indexOf("/api/") !== 0) return realFetch(input, init);
    init = init || {};
    var headers = {}; Object.keys(init.headers || {}).forEach(function (k) { headers[k.toLowerCase()] = init.headers[k]; });
    var req = { method: (init.method || "GET").toUpperCase(), headers: headers, json: init.body ? JSON.parse(init.body) : {} }, res = {};
    return new Promise(function (ok) { setTimeout(ok, 120 + Math.random() * 180); })   // latencia realista
      .then(function () { return api(req, res, u); })
      .catch(function (e) { console.error(e); send(res, 500, { error: "Error interno de la demo" }); })
      .then(function () { return new Response(JSON.stringify(res.obj), { status: res.code || 500, headers: { "Content-Type": "application/json" } }); });
  };

  // Aviso discreto en el panel: los datos de la demo viven en este navegador
  if (/panel/.test(location.pathname)) document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div"); b.className = "demo-ribbon";
    b.innerHTML = "Modo demo · los datos se guardan solo en este navegador y se regeneran cada día · PIN 1234";
    document.body.appendChild(b);
  });
})();
