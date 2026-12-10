// Almacén de datos del piloto: profesionales, citas y ajustes en un JSON local.
// Toda la lógica de horarios (también partidos), duración de tratamientos, disponibilidad, asignación de profesional,
// recordatorios y seguimientos vive aquí, y la usan el asistente (web, WhatsApp y teléfono), el formulario de cita y el panel.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const WEB_DIR = path.resolve(here, "../web");
const DATA_DIR = path.join(here, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const TZ = "Europe/Madrid";

/* ---------- Datos de la clínica (misma fuente que la web: web/js/data.js) ---------- */
export function loadSite() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(WEB_DIR, "js/data.js"), "utf8"), ctx);
  return ctx.window;
}
export const SITE_DATA = loadSite();

// Catálogo plano de tratamientos (cada uno sabe su categoría)
export const SERVICE_LIST = SITE_DATA.SERVICES.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id, catTitle: c.title })));
export const BOOKABLE = SERVICE_LIST.filter((s) => s.reservable !== false);
export const svc = (id) => SERVICE_LIST.find((s) => s.id === id);

/* ---------- Utilidades de fecha/hora ---------- */
export const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
export const toHHMM = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s + "T12:00:00Z"));
export const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
export function nowLocal() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
export const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
export const fmtDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const normPhone = (s) => String(s || "").replace(/\D/g, "").slice(-9);
const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Franjas de apertura de un día (["10:00–20:30"] o, con horario partido, ["10:00–14:00", "16:00–20:00"])
export function windowsFor(date) {
  const wd = weekday(date);
  const row = SITE_DATA.SITE.hours.find((h) => h.dias.includes(wd));
  return row ? row.slots : [];
}
const parseWin = (w) => { const [a, b] = w.split(/[–-]/).map((x) => toMin(x.trim())); return [a, b <= a ? b + 1440 : b]; };
export const nextOpenDay = (from) => { for (let i = 1; i <= 14; i++) { const f = addDays(from, i); if (windowsFor(f).length) return f; } return addDays(from, 1); };

/* ---------- Base de datos ---------- */
const DEFAULT_SETTINGS = {
  intervaloMin: 30,           // cada cuántos minutos se ofrecen horas de cita
  margenMin: 0,               // tiempo extra entre dos pacientes del mismo profesional (preparar y desinfectar la cabina)
  antelacionMinMin: 120,      // no se reserva online para dentro de menos de X min
  duracionMaxAgenteMin: 120   // citas más largas: quedan como solicitud pendiente
};
const defaultStaff = () => SITE_DATA.TEAM.map((t) => ({ id: t.id, nombre: t.name, rol: t.role.es, cats: [...t.cats], libre: [...(t.libre || [])], activo: true }));

let db = null;
export const newId = (p) => p + crypto.randomBytes(4).toString("hex");
function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c; do { c = "NC-" + Array.from(crypto.randomBytes(4), (b) => A[b % A.length]).join(""); } while (db && db.citas.some((r) => r.codigo === c));
  return c;
}

// Duración, precio y categorías de una lista de tratamientos
export function summarize(ids) {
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

export function load() {
  if (db) return db;
  try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { db = null; }
  if (!db || !Array.isArray(db.citas) || !Array.isArray(db.profesionales)) resetDemo();
  db.ajustes = { ...DEFAULT_SETTINGS, ...(db.ajustes || {}) };
  return db;
}
export function save() { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DB_FILE + ".tmp", JSON.stringify(db, null, 2)); fs.renameSync(DB_FILE + ".tmp", DB_FILE); }
export function resetDemo() {
  db = { profesionales: defaultStaff(), ajustes: { ...DEFAULT_SETTINGS }, citas: [] };
  seedCitas(db);
  save();
  return db;
}

/* ---------- Horarios y disponibilidad ---------- */
export const ACTIVE = ["confirmada", "en_clinica", "pendiente"]; // citas vivas: ocupan al profesional
export const DONE = ["realizada"];                               // tratamiento hecho

// Horas en las que puede empezar una cita de "dur" minutos (debe acabar dentro de la misma franja)
export function startTimes(date, dur = 0, s = load().ajustes) {
  const out = [];
  for (const w of windowsFor(date)) {
    const [a, b] = parseWin(w);
    for (let t = a; t + Math.max(dur, s.intervaloMin) <= b && t < 1440; t += s.intervaloMin) out.push(toHHMM(t));
  }
  return out;
}

const staffById = (d, id) => d.profesionales.find((p) => p.id === id);
export const staffName = (id, d = load()) => staffById(d, id)?.nombre || null;
// Encuentra un profesional por id, nombre completo o solo el nombre ("Nuria", "Salas", "doctora Salas")
export function findStaff(q, d = load()) {
  const n = norm(q).replace(/^(la |el )?(dra\.?|dr\.?|doctora|doctor)\s+/, ""); if (!n) return null;
  const words = (p) => norm(p.nombre).replace(/^(dra|dr)\.?\s+/, "").split(/\s+/);
  return d.profesionales.find((p) => p.id === n || norm(p.nombre) === norm(q)) || d.profesionales.find((p) => words(p).join(" ") === n) ||
    d.profesionales.find((p) => words(p).includes(n.split(" ")[0])) || null;
}
export const canDo = (p, cats, date) => p.activo && p.cats.length > 0 && !(date && p.libre.includes(weekday(date))) && cats.every((c) => p.cats.includes(c));

// ¿Está libre el profesional de start a start+dur, respetando el margen entre pacientes?
function staffFree(d, staffId, date, start, dur, excludeId) {
  const m = d.ajustes.margenMin, end = start + dur;
  return !d.citas.some((r) => r.id !== excludeId && r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado)) &&
    start < toMin(r.hora) + r.duracion + m && toMin(r.hora) < end + m);
}
export const bookedMinutes = (d, staffId, date) => d.citas.filter((r) => r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado))).reduce((s, r) => s + r.duracion, 0);

// Elige profesional: el pedido si puede, o el que esté libre, haga esos tratamientos y tenga menos carga ese día
export function assignStaff(d, date, time, ids, prefer, excludeId, dur) {
  const sum = summarize(ids), min = dur || sum.min, start = toMin(time);
  const list = d.profesionales.filter((p) => (!prefer || p.id === prefer) && canDo(p, sum.cats, date) && staffFree(d, p.id, date, start, min, excludeId));
  if (!list.length) return null;
  list.sort((a, b) => bookedMinutes(d, a.id, date) - bookedMinutes(d, b.id, date));
  return { profesional: list[0].id, nombre: list[0].nombre, duracion: min, precio: sum.precio, desde: sum.desde };
}

// Comprueba si se puede dar una cita. Devuelve { ok, motivo?, asignacion? }
export function checkSlot(date, time, ids, prefer, { excludeId, ignoreRules, dur } = {}) {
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
export function freeTimes(date, ids, prefer, excludeId) {
  const min = summarize(ids).min;
  return startTimes(date, min).filter((t) => checkSlot(date, t, ids, prefer, { excludeId }).ok);
}
// Próximos días con hueco (fecha y primeras horas libres)
export function nextDays(fromDate, ids, prefer, n = 3, excludeId) {
  const out = [];
  for (let i = 0; i < 30 && out.length < n; i++) {
    const f = addDays(fromDate, i), l = windowsFor(f).length ? freeTimes(f, ids, prefer, excludeId) : [];
    if (l.length) out.push({ fecha: f, dia: fmtDate(f), primeras: l.slice(0, 4), total: l.length });
  }
  return out;
}

/* ---------- Operaciones sobre citas ---------- */
const bool = (v) => v === true || v === "true" || v === 1 || v === "1" || v === "si";
export function createCita(data) {
  const d = load(), ts = new Date().toISOString(), sum = summarize(data.servicios);
  const r = { id: newId("c"), codigo: newCode(), fecha: data.fecha, hora: data.hora, servicios: [...data.servicios], duracion: +data.duracion || sum.min, precio: sum.precio, desde: sum.desde,
    profesional: data.profesional || null, elegido: !!data.elegido, nombre: String(data.nombre || "").trim(), telefono: String(data.telefono || "").trim(),
    email: String(data.email || "").trim(), primeraVisita: data.primeraVisita == null ? null : bool(data.primeraVisita), recordado: false, seguimiento: null,
    estado: data.estado || "confirmada", observaciones: String(data.observaciones || "").trim().slice(0, 600), notasInternas: String(data.notasInternas || "").trim(),
    origen: data.origen || "manual", canal: data.canal || null, creada: ts, actualizada: ts };
  d.citas.push(r); save();
  return r;
}
export function updateCita(id, changes) {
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
export function findCitas(q, fecha, hora) {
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
export function seguimientos(d = load(), today = nowLocal().date) {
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
export function validName(n) { return String(n || "").trim().split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length >= 2; }
export function validPhone(t) { return String(t || "").replace(/\D/g, "").length >= 9; }
export const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
export const ID_ERROR = "Para la cita hacen falta nombre y al menos un apellido y un teléfono de contacto (9 dígitos o más). Pídeselos al paciente.";
