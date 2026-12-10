// Genera web/js/demo-api.js: una copia del servidor que funciona dentro del navegador,
// para que la demo publicada en GitHub Pages (sin servidor) tenga formulario de citas y panel operativos.
// Usa EXACTAMENTE la misma lógica de server/store.mjs y de las rutas de server/server.mjs (se copia de ahí),
// guardando los datos en el localStorage del visitante. El asistente con IA no corre en el navegador:
// en la demo responde un asistente guiado que informa de precios y huecos reales.
//
// Uso (cada vez que cambies store.mjs o las rutas de server.mjs):   node tools/build-demo.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8").replace(/\r\n/g, "\n");
const must = (s, what) => { if (!s) throw new Error("build-demo: no encuentro " + what + " (¿ha cambiado el código del servidor?)"); return s; };
const between = (src, a, b, what) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); must(i > -1 && j > -1, what); return src.slice(i, j); };

/* ---------- store.mjs → módulo de navegador ---------- */
let store = read("server/store.mjs");
store = store.replace(/^import .*\n/gm, "");
store = store.replace(/^const here = .*\n/m, "").replace(/^export const WEB_DIR = .*\n/m, "").replace(/^const DATA_DIR = .*\n/m, "").replace(/^const DB_FILE = .*\n/m, "");
store = store.replace(/export function loadSite\(\) \{[\s\S]*?\n\}\n/, () => "export function loadSite() { return window; }\n");
must(store.includes("loadSite() { return window; }"), "loadSite");
store = store.replace(/crypto\.randomBytes\(4\)\.toString\("hex"\)/g, "hex(4)").replace(/crypto\.randomBytes\((\d+)\)/g, "rnd($1)");
store = store.replace(/db = JSON\.parse\(fs\.readFileSync\(DB_FILE, "utf8"\)\);/, () => "const raw = JSON.parse(localStorage.getItem(KEY) || \"null\"); db = raw && raw.dia === nowLocal().date ? raw.db : null;");
must(store.includes("localStorage.getItem(KEY)"), "lectura de la base de datos");
store = store.replace(/export function save\(\) \{.*\}\n/, () => "export function save() { try { localStorage.setItem(KEY, JSON.stringify({ dia: nowLocal().date, db })); } catch (e) { /* sin espacio: la demo sigue en memoria */ } }\n");
must(store.includes("localStorage.setItem(KEY"), "save()");
must(!/\b(fs|path|vm)\./.test(store) && !/crypto\.randomBytes/.test(store), "restos de módulos de Node en store.mjs");
const storeExports = [...store.matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)].map((m) => m[1]);
store = store.replace(/^export /gm, "");

/* ---------- server.mjs: validación y rutas de la API ---------- */
const server = read("server/server.mjs");
const validation = between(server, "/* ---------- Validación de citas manuales ---------- */", "async function api(", "validación de citas");
let routes = between(server, "async function api(", "/* ---------- Estáticos ---------- */", "rutas de la API");
must(routes.includes('if (p === "/api/chat" && m === "POST")'), "ruta del chat");
// El chat con IA necesita el servidor: en la demo lo atiende el asistente guiado
routes = routes.replace(/if \(p === "\/api\/chat" && m === "POST"\) \{[\s\S]*?\n  \}\n/, () => 'if (p === "/api/chat" && m === "POST") { const b = await body(req); return send(res, 200, demoChat(String(b.mensaje || ""))); }\n');
must(routes.includes("demoChat("), "sustitución del chat");
const publicCita = must((read("server/agent.mjs").match(/const publicCita = [\s\S]*?\}\);\n/) || [])[0], "publicCita");

const out = `/* GENERADO por tools/build-demo.mjs a partir de server/store.mjs y server/server.mjs: no editar a mano.
   Modo demo sin servidor (GitHub Pages o ?demo=1): las llamadas a /api/* se atienden aquí, en el navegador,
   con la misma lógica que el servidor real. Los datos se guardan en este navegador y se regeneran cada día. */
(function () {
  "use strict";
  var DEMO = /\\.github\\.io$/.test(location.hostname) || location.protocol === "file:" || /[?&]demo=1\\b/.test(location.search);
  if (!DEMO) return;
  window.NACAR_DEMO = true;
  var KEY = "nacarDemoDB";
  var rnd = function (n) { return crypto.getRandomValues(new Uint8Array(n)); };
  var hex = function (n) { return Array.from(rnd(n), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); };

  /* ===== server/store.mjs ===== */
${store}
  var S = { ${storeExports.join(", ")} };

  /* ===== agent.mjs (formato público de una cita) ===== */
  ${publicCita}
  /* ===== server/server.mjs (validación y rutas) ===== */
  var PIN = "1234";
  var overLimit = function () { return false; };
  var clientIp = function () { return "demo"; };
  var pinEq = function (a, b) { return String(a || "") === String(b); };
  var CHAT_PER_IP = 0, CHAT_PER_DAY = 0, FORM_PER_IP = 0, FORM_PER_DAY = 0;
  var send = function (res, code, obj) { res.code = code; res.obj = obj; return true; };
  var body = function (req) { return Promise.resolve(req.json || {}); };
${validation}
${routes}

  /* ===== Asistente guiado de la demo ===== */
  var nrm = function (x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, ""); };
  var KW = [["arrug|frente|entrecejo|patas de gallo|botox|wrinkle|forehead", "arrugas"], ["labio|lip", "labios"], ["ojera|dark circle|under.?eye", "ojeras"],
    ["higiene|limpieza|facial clean", "higiene-facial"], ["peeling", "peeling"], ["mancha|ipl|spot", "ipl-manchas"], ["acne|cicatri|microneedl", "microneedling"],
    ["axila|underarm", "laser-axilas"], ["ingle|bikini", "laser-ingles"], ["pierna|leg", "laser-piernas"], ["laser|depila|hair removal", "laser-piernas"],
    ["grasa|criolip|abdomen|michelin|fat", "criolipolisis"], ["celulit|maderoter", "maderoterapia"], ["presoter|piernas cansadas|retenci", "presoterapia"],
    ["caida|pelo|capilar|alopec|prp", "prp-capilar"], ["flacid|hilo|ovalo|sagging", "hilos"], ["nariz|rino|nose", "rinomodelacion"], ["valoracion|consulta|asesor|no se que|assessment", "valoracion-medica"]];
  function demoChat(msg) {
    var en = document.documentElement.lang === "en", t = nrm(msg), tr = function (es, e) { return en ? e : es; };
    var tail = tr("\\n\\n(Demo sin servidor: aquí el asistente informa con datos reales de la agenda. En la versión instalada, con IA, también reserva, cambia y cancela citas por ti en la web, WhatsApp y por teléfono. Para reservar ahora usa la pestaña «Formulario».)",
      "\\n\\n(Server-less demo: here the assistant answers with real agenda data. In the installed AI version it also books, changes and cancels appointments for you on the web, WhatsApp and by phone. To book now, use the 'Form' tab.)");
    if (/cancel|cambiar|mover|anular|change|resched/.test(t))
      return { texto: tr("Para cambiar o cancelar una cita, el asistente la busca por tu nombre o teléfono y te ofrece otros huecos libres al momento. En esta demo puedes probarlo desde el panel de la clínica (PIN 1234).", "To change or cancel, the assistant finds your booking by name or phone and offers other free slots instantly. In this demo you can try it from the clinic panel (PIN 1234).") + tail };
    var hit = KW.find(function (k) { return new RegExp(k[0]).test(t); }), sv = hit && S.svc(hit[1]);
    if (!sv) return { texto: tr("¡Hola! Cuéntame qué te gustaría mejorar (arrugas, labios, manchas, depilación láser, grasa localizada, caída del pelo…) y te digo el tratamiento, el precio y el primer hueco libre. Si no lo tienes claro, la valoración médica es gratuita.",
      "Hi! Tell me what you'd like to improve (lines, lips, spots, laser hair removal, stubborn fat, hair loss…) and I'll tell you the treatment, the price and the first free slot. If you're not sure, the medical assessment is free.") + tail };
    var price = sv.p === 0 ? tr("gratis", "free") : (sv.desde ? tr("desde ", "from ") : "") + sv.p + " €";
    var info = (en ? sv.n.en : sv.n.es) + ": " + price + " · " + sv.min + " min. " + (en ? sv.d.en : sv.d.es);
    if (sv.consulta) return { texto: info + "\\n\\n" + tr("Este tratamiento necesita una valoración médica previa (gratuita): eliges día y hora en el formulario y la clínica te llama para confirmarla.", "This treatment needs a prior medical assessment (free): pick a day and time in the form and the clinic will call you to confirm.") + tail };
    var days = S.nextDays(S.nowLocal().date, [sv.id], null, 2);
    var slots = days.map(function (d) { return S.fmtDate(d.fecha) + ": " + d.primeras.slice(0, 3).join(", "); }).join(" · ");
    return { texto: info + "\\n\\n" + (slots ? tr("Primeros huecos libres — ", "First free slots — ") + slots + "." : tr("Ahora mismo no veo huecos en los próximos días: llama a la clínica y te buscan uno.", "No free slots in the next few days: call the clinic and they'll find you one.")) + tail };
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
`;
fs.writeFileSync(path.join(root, "web/js/demo-api.js"), out);
console.log("web/js/demo-api.js generado (" + Math.round(out.length / 1024) + " KB, " + storeExports.length + " funciones del almacén)");
