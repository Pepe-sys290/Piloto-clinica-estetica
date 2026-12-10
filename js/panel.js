/* Panel de la clínica: agenda por profesional, pacientes del día, recordatorios, seguimientos, citas manuales, equipo y ajustes. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  var toHHMM = function (m) { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  var addDays = function (f, n) { var d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var dayName = function (f, opt) { return new Date(f + "T12:00:00Z").toLocaleDateString("es-ES", Object.assign({ timeZone: "UTC" }, opt)); };
  var weekday = function (f) { return new Date(f + "T12:00:00Z").getUTCDay(); };
  var daysBetween = function (a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5); };
  var money = function (n) { return n.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €"; };
  var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + String(r).padStart(2, "0") : "") : m + " min"; };
  var first = function (n) { return String(n || "").split(" ")[0]; };
  var short = function (n) { var p = String(n || "").split(" "); if (/^Dra?\.$/.test(p[0])) return p[0] + " " + (p[2] || p[1] || ""); return p[0] + (p[1] ? " " + p[1].charAt(0) + "." : ""); };

  // Catálogo de tratamientos (de web/js/data.js)
  var CATS = window.SERVICES, SVC = {}, SITE = window.SITE;
  CATS.forEach(function (c) { c.items.forEach(function (i) { SVC[i.id] = Object.assign({ cat: c.id }, i); }); });
  var catTitle = function (id) { var c = CATS.find(function (x) { return x.id === id; }); return c ? c.title.es : id; };
  var svcNames = function (ids) { return ids.map(function (id) { return SVC[id] ? SVC[id].n.es : id; }).join(" + "); };
  var DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], DAYS_L = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];

  var ACTIVE = ["confirmada", "en_clinica", "pendiente"], DONE = ["realizada"];
  var ESTADO = { confirmada: "Confirmada", pendiente: "Valoración pendiente", en_clinica: "En clínica", realizada: "Realizada", cancelada: "Cancelada", no_presentado: "No vino" };
  // Palabras que conviene ver antes de tratar (las cuenta el paciente en observaciones)
  var ALERT = /alerg|embaraz|lactan|anticoagul|sintrom|herpes|reacci|hinch|morat|infecci|dolor|urgente|queloide|marcapasos|isotretino|roacut|autoinmun|diabet/i;
  var CANAL = { whatsapp: "💬 WhatsApp", telefono: "📞 Teléfono", web: "🤖 Asistente web", formulario: "📝 Formulario web" };
  var canalTag = function (r) { return r.origen === "manual" ? '<span class="tag">✍️ Manual</span>' : '<span class="tag ' + (r.canal === "formulario" ? "form" : "agente") + '">' + (CANAL[r.canal] || "🤖 Asistente") + "</span>"; };

  var pin = sessionStorage.getItem("panelPin") || "";
  var st = { tab: "agenda", fecha: null, data: null, seen: null, dayCache: {} };

  /* ---------- API ---------- */
  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "Content-Type": "application/json", "X-Panel-Pin": pin }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401) { logout(); throw j; }
          if (!r.ok) { j.status = r.status; throw j; }
          return j;
        });
      });
  }
  function toast(msg, cls) {
    var t = document.createElement("div"); t.className = "toast " + (cls || ""); t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(function () { t.remove(); }, 6000);
  }

  /* ---------- Acceso ---------- */
  function logout() { pin = ""; sessionStorage.removeItem("panelPin"); $("#app").hidden = true; $("#login").hidden = false; }
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault(); pin = e.target.pin.value.trim();
    api("POST", "/api/panel/login").then(function () { sessionStorage.setItem("panelPin", pin); start(); })
      .catch(function (x) { var el = $("#loginErr"); el.textContent = (x && x.error) || "PIN incorrecto."; el.hidden = false; });
  });
  function start() { $("#login").hidden = true; $("#app").hidden = false; load(); }

  /* ---------- Carga y refresco ---------- */
  function load(silent) {
    return api("GET", "/api/panel/estado" + (st.fecha ? "?fecha=" + st.fecha : "")).then(function (d) {
      notifyChanges(d, silent);
      st.data = d; st.fecha = d.fecha; st.dayCache[d.fecha] = d.citas;
      $("#live").classList.remove("off");
      render();
    }).catch(function (e) { if (e && e.status !== 401) $("#live").classList.add("off"); });
  }
  // Avisos de citas nuevas o cambiadas por el asistente o el formulario desde el último refresco
  function notifyChanges(d, silent) {
    var prev = st.seen; st.seen = {}; st.fresh = {};
    d.recientes.forEach(function (r) { st.seen[r.id] = r.actualizada; });
    if (!prev || silent) return;
    d.recientes.forEach(function (r) {
      if (prev[r.id] === r.actualizada || r.origen === "manual") return;
      st.fresh[r.id] = 1;
      var cuando = dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" }) + " " + r.hora;
      var txt = !(r.id in prev) && r.creada === r.actualizada
        ? (r.estado === "pendiente" ? "Valoración solicitada" : "Nueva cita") + " (" + (CANAL[r.canal] || "online") + "): " + r.nombre + " · " + svcNames(r.servicios) + " · " + cuando
        : (r.estado === "cancelada" ? "Cita cancelada por el paciente: " : "Cita cambiada por el paciente: ") + r.nombre + " · " + svcNames(r.servicios) + " · " + cuando;
      toast(txt, r.canal === "formulario" ? "form" : "agent");
    });
  }
  setInterval(function () { if (pin && !$("#app").hidden && !$("#resDlg").open && !document.hidden) load(); }, 8000);

  /* ---------- Pestañas ---------- */
  $$(".tabs button").forEach(function (b) {
    b.onclick = function () {
      st.tab = b.dataset.tab;
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      $$(".tab-panel").forEach(function (p) { p.hidden = p.id !== "tab-" + st.tab; });
      render();
    };
  });
  function render() { if (!st.data) return; renderAgenda(); renderStaff(); renderSettings(); }

  /* ---------- Mensajes de WhatsApp ---------- */
  function waLink(tel, text) {
    var t = String(tel).replace(/\D/g, ""); if (t.length === 9) t = "34" + t;
    return "https://wa.me/" + t + "?text=" + encodeURIComponent(text);
  }
  function whenText(f) {
    var n = daysBetween(st.data.hoy, f);
    return n === 0 ? "hoy" : n === 1 ? "mañana" : "el " + dayName(f, { weekday: "long", day: "numeric" });
  }
  function waReminder(r) {
    var p = staff(r.profesional);
    return waLink(r.telefono, "Hola " + first(r.nombre) + ", te escribimos de " + SITE.fullName + " para recordarte tu cita de " + svcNames(r.servicios).toLowerCase() + " " + whenText(r.fecha) + " a las " + r.hora +
      (p ? " con " + p.nombre : "") + ". Te esperamos en " + SITE.address.street + " (mejor 5 minutos antes). Si no puedes venir, contéstanos a este mensaje y te damos otro hueco. ¡Gracias!");
  }
  function waAftercare(r) {
    var p = staff(r.profesional);
    return waLink(r.telefono, "Hola " + first(r.nombre) + ", soy " + (p ? first(p.nombre.replace(/^Dra?\.\s*/, "")) : "el equipo") + " de " + SITE.fullName + ". ¿Qué tal te encuentras después del tratamiento de hoy? Cualquier duda que tengas, escríbenos por aquí. ¡Un abrazo!");
  }
  function waPending(r) {
    return waLink(r.telefono, "Hola " + first(r.nombre) + ", te escribimos de " + SITE.fullName + " por tu solicitud de " + svcNames(r.servicios).toLowerCase() + ". Para este tratamiento el médico hace primero una valoración (gratuita). ¿Te viene bien " + whenText(r.fecha) + " a las " + r.hora + " o prefieres otro momento?");
  }
  function waFollow(s) {
    var p = staff(s.profesional), who = p ? first(p.nombre.replace(/^Dra?\.\s*/, "")) : "el equipo";
    var txt = s.tipo === "revision"
      ? "Hola " + first(s.nombre) + ", soy " + who + " de " + SITE.fullName + ". Ya han pasado unos días desde tu tratamiento de " + s.servicio.toLowerCase() + ": ¿qué tal te encuentras? Te toca la revisión, que está incluida en el precio. ¿Te busco un hueco esta semana?"
      : "Hola " + first(s.nombre) + ", soy " + who + " de " + SITE.fullName + ". Te toca la siguiente sesión de " + s.servicio.toLowerCase() + " para mantener el ritmo del tratamiento. ¿Te reservo un hueco esta semana?";
    return waLink(s.telefono, txt);
  }
  function waFor(r) { return r.estado === "pendiente" ? waPending(r) : r.estado === "realizada" ? waAftercare(r) : waReminder(r); }

  /* ---------- Agenda ---------- */
  $("#dayPick").onchange = function (e) { if (e.target.value) { st.fecha = e.target.value; load(true); } };
  $("#prevDay").onclick = function () { st.fecha = addDays(st.fecha, -1); load(true); };
  $("#nextDay").onclick = function () { st.fecha = addDays(st.fecha, 1); load(true); };
  $("#todayBtn").onclick = function () { st.fecha = st.data.hoy; load(true); };
  $("#q").oninput = renderList; $("#showCancelled").onchange = renderList; $("#staffFilter").onchange = renderList;

  function staff(id) { return st.data.profesionales.find(function (x) { return x.id === id; }); }
  function sName(id) { var p = staff(id); return p ? p.nombre : "Sin asignar"; }
  var isPro = function (p) { return p.cats && p.cats.length > 0; };
  function openMinutes(d) { return d.franjas.reduce(function (s, w) { var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); return s + (b > a ? b - a : b + 1440 - a); }, 0); }
  function working(d) { var wd = weekday(d.fecha); return d.profesionales.filter(function (p) { return p.activo && isPro(p) && p.libre.indexOf(wd) < 0; }); }

  function renderAgenda() {
    var d = st.data;
    $("#dayPick").value = d.fecha;
    $("#dayTitle").textContent = dayName(d.fecha, { weekday: "long", day: "numeric", month: "long" }) + (d.fecha === d.hoy ? " · hoy" : "") + (d.franjas.length ? "" : " · cerrado");
    $("#week").innerHTML = d.proximos.map(function (p) {
      return '<button type="button" data-f="' + p.fecha + '"' + (p.fecha === d.fecha ? ' aria-current="true"' : "") + ' class="' + (p.cerrado ? "closed" : "") + (p.fecha < d.hoy ? " past" : "") + (p.fecha === d.hoy ? " today" : "") + '"><b>' +
        esc(dayName(p.fecha, { weekday: "short", day: "numeric" }) + (p.fecha === d.hoy ? " · hoy" : "")) + "</b><span>" + (p.cerrado ? "Cerrado" : p.citas + " pacientes · " + money(p.importe)) + "</span></button>";
    }).join("");
    $$("#week button").forEach(function (b) { b.onclick = function () { st.fecha = b.dataset.f; load(true); }; });

    var live = d.citas.filter(function (r) { return (ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1) && r.estado !== "pendiente"; });
    var booked = live.filter(function (r) { return r.profesional; }).reduce(function (s, r) { return s + r.duracion; }, 0);
    var cap = working(d).length * openMinutes(d), occ = cap ? Math.round(booked / cap * 100) : 0;
    var importe = live.reduce(function (s, r) { return s + r.precio; }, 0);
    var online = live.filter(function (r) { return r.origen !== "manual"; }).length;
    var hechas = live.filter(function (r) { return r.estado === "realizada"; }).length, enCl = live.filter(function (r) { return r.estado === "en_clinica"; }).length;
    var nuevas = live.filter(function (r) { return r.primeraVisita; }).length;
    $("#kpis").innerHTML =
      kpi("Pacientes del día", live.length, enCl + " en clínica · " + hechas + " atendidos") +
      kpi("Facturación prevista", money(importe), "precios de lista (los «desde», al mínimo)") +
      kpi("Ocupación de agenda", occ + "%", dur(booked) + " de " + dur(cap) + " de profesionales", occ) +
      kpi("Citas online", live.length ? Math.round(online / live.length * 100) + "%" : "—", online + " de " + live.length + " sin llamar a recepción") +
      kpi("Primeras visitas", nuevas, nuevas ? "pacientes nuevos: cuidad la acogida" : "ningún paciente nuevo") +
      kpi("Valoraciones pendientes", d.pendientes.length, d.pendientes.length ? "hay que llamar al paciente" : "todo al día");

    var pb = $("#pendingBox");
    if (d.pendientes.length) {
      pb.hidden = false;
      pb.innerHTML = "<h4>🩺 " + d.pendientes.length + " solicitud(es) de valoración por confirmar: llamar o escribir al paciente</h4><ul>" + d.pendientes.slice(0, 6).map(function (r) {
        return '<li><button type="button" data-id="' + r.id + '"><b>' + esc(r.nombre) + "</b> · " + esc(svcNames(r.servicios)) + " · 📞 " + esc(r.telefono) +
          " · prefiere " + esc(dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" })) + " " + r.hora + (r.observaciones ? " — " + esc(r.observaciones) : "") + '</button> <a class="quick wa" target="_blank" rel="noopener" href="' + waPending(r) + '">💬 Escribir</a></li>';
      }).join("") + "</ul>";
      $$("button", pb).forEach(function (b) { b.onclick = function () { openRes(d.pendientes.find(function (x) { return x.id === b.dataset.id; })); }; });
    } else pb.hidden = true;

    var sf = $("#staffFilter"), cur = sf.value;
    sf.innerHTML = '<option value="">Toda la clínica</option>' + d.profesionales.filter(isPro).map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + "</option>"; }).join("") + '<option value="_none">Sin asignar</option>';
    sf.value = cur;
    renderCare(); renderList(); renderOcc();
  }
  function kpi(label, val, sub, pct) {
    return '<div class="kpi"><span>' + label + "</span><b>" + val + "</b><small>" + esc(sub) + "</small>" + (pct != null ? '<div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' : "") + "</div>";
  }

  /* Recordatorios (citas confirmadas del próximo día de apertura) y seguimientos (revisiones y sesiones que tocan) */
  function renderCare() {
    var d = st.data, rc = d.recordatorios || { citas: [] }, fu = d.seguimientos || [];
    var done = rc.citas.filter(function (r) { return r.recordado; }).length;
    $("#remindSub").textContent = rc.citas.length ? "Citas de " + whenText(rc.fecha) + ": " + done + " de " + rc.citas.length + " avisados. Un recordatorio reduce mucho los «no vino»." : "";
    $("#remindList").innerHTML = rc.citas.length ? rc.citas.map(function (r) {
      return '<div class="care-row' + (r.recordado ? " ok" : "") + '"><span class="ct">' + r.hora + '</span><div class="cw"><b>' + esc(r.nombre) + "</b><small>" + esc(svcNames(r.servicios)) + " · " + esc(short(sName(r.profesional))) + "</small></div>" +
        (r.recordado ? '<span class="tag ok">✓ Avisado</span><a class="quick" target="_blank" rel="noopener" data-remind="' + r.id + '" href="' + waReminder(r) + '">Reenviar</a>'
          : '<a class="quick wa" target="_blank" rel="noopener" data-remind="' + r.id + '" href="' + waReminder(r) + '">💬 Recordar</a>') + "</div>";
    }).join("") : '<p class="empty sm">No hay citas confirmadas para el próximo día de apertura.</p>';
    $$("#remindList [data-remind]").forEach(function (a) {
      a.addEventListener("click", function () { api("PUT", "/api/panel/citas/" + a.dataset.remind, { recordado: true }).then(function () { load(true); }); });
    });

    $("#followList").innerHTML = fu.length ? fu.map(function (s) {
      var when = s.faltan === 0 ? "toca hoy" : s.faltan > 0 ? "toca en " + s.faltan + " día" + (s.faltan > 1 ? "s" : "") : "tocaba hace " + -s.faltan + " día" + (s.faltan < -1 ? "s" : "");
      return '<div class="care-row' + (s.enviado ? " ok" : "") + '"><span class="ct ' + (s.faltan < 0 ? "late" : "") + '">' + (s.tipo === "revision" ? "Revisión" : "Sesión") + '</span><div class="cw"><b>' + esc(s.nombre) + "</b><small>" + esc(s.servicio) + " · último tratamiento el " + esc(dayName(s.fecha, { day: "numeric", month: "short" })) + " · <em>" + when + "</em></small></div>" +
        (s.enviado ? '<span class="tag ok">Mensaje enviado</span>' : '<a class="quick wa" target="_blank" rel="noopener" data-follow="' + s.id + '" href="' + waFollow(s) + '">💬 Escribir</a>') +
        '<button type="button" class="quick" data-book="' + s.id + '">+ Cita</button><button type="button" class="quick" data-done="' + s.id + '" title="Quitar de la lista">✓</button></div>';
    }).join("") : '<p class="empty sm">Nadie pendiente de revisión o de siguiente sesión esta semana.</p>';
    $$("#followList [data-follow]").forEach(function (a) {
      a.addEventListener("click", function () { api("PUT", "/api/panel/citas/" + a.dataset.follow, { seguimiento: "enviado" }).then(function () { load(true); }); });
    });
    $$("#followList [data-done]").forEach(function (b) {
      b.onclick = function () { api("PUT", "/api/panel/citas/" + b.dataset.done, { seguimiento: "hecho" }).then(function () { toast("Seguimiento cerrado"); load(true); }); };
    });
    $$("#followList [data-book]").forEach(function (b) {
      b.onclick = function () {
        var s = fu.find(function (x) { return x.id === b.dataset.book; }), f = s.vence < d.hoy ? d.hoy : s.vence;
        openRes(null, { fecha: f, servicios: [s.tipo === "revision" && SVC.revision ? "revision" : s.servicioId], nombre: s.nombre, telefono: s.telefono, profesional: s.profesional, primeraVisita: false,
          notasInternas: (s.tipo === "revision" ? "Revisión de " : "Siguiente sesión de ") + s.servicio.toLowerCase() + " (tratamiento del " + dayName(s.fecha, { day: "numeric", month: "short" }) + ")." });
      };
    });
  }

  function renderList() {
    var d = st.data; if (!d) return;
    var q = $("#q").value.trim().toLowerCase(), qd = q.replace(/\D/g, ""), showC = $("#showCancelled").checked, sf = $("#staffFilter").value;
    var list = d.citas.filter(function (r) {
      if (!showC && (r.estado === "cancelada" || r.estado === "no_presentado")) return false;
      if (sf && (sf === "_none" ? r.profesional : r.profesional !== sf)) return false;
      if (!q) return true;
      return (qd.length >= 3 && String(r.telefono).replace(/\D/g, "").indexOf(qd) > -1) || (r.nombre + " " + r.email + " " + r.codigo + " " + r.observaciones + " " + svcNames(r.servicios) + " " + sName(r.profesional)).toLowerCase().indexOf(q) > -1;
    });
    if (!list.length) { $("#resList").innerHTML = '<p class="empty">' + (d.franjas.length ? "No hay pacientes" + (q || sf ? " que coincidan" : " este día") + "." : "La clínica cierra este día.") + "</p>"; return; }
    var groups = [["Mañana", function (r) { return toMin(r.hora) < 14 * 60; }], ["Tarde", function (r) { return toMin(r.hora) >= 14 * 60; }]];
    $("#resList").innerHTML = groups.map(function (g) {
      var l = list.filter(g[1]); if (!l.length) return "";
      var sum = l.filter(function (r) { return ["cancelada", "no_presentado", "pendiente"].indexOf(r.estado) < 0; }).reduce(function (s, r) { return s + r.precio; }, 0);
      return '<div class="service"><span>' + g[0] + "</span><span>" + l.length + " paciente" + (l.length > 1 ? "s" : "") + " · " + money(sum) + "</span></div>" + l.map(resRow).join("");
    }).join("");
    $$("#resList .res").forEach(function (el) {
      el.onclick = function (e) {
        var r = d.citas.find(function (x) { return x.id === el.dataset.id; });
        var a = e.target.closest("a");
        if (a) { if (a.dataset.remind) api("PUT", "/api/panel/citas/" + r.id, { recordado: true }).then(function () { load(true); }); return; }
        if (e.target.dataset.quick) { e.stopPropagation(); quickStatus(r, e.target.dataset.quick); } else openRes(r);
      };
    });
  }
  function resRow(r) {
    var p = staff(r.profesional);
    var quick = r.estado === "confirmada" ? (r.recordado ? '<span class="tag ok">✓ Avisado</span>' : '<a class="quick wa" target="_blank" rel="noopener" data-remind="1" href="' + waReminder(r) + '">💬 Recordar</a>') + '<button type="button" class="quick" data-quick="en_clinica">Ha llegado</button>'
      : r.estado === "en_clinica" ? '<button type="button" class="quick go" data-quick="realizada">Finalizar</button>'
      : r.estado === "realizada" ? '<a class="quick" target="_blank" rel="noopener" href="' + waAftercare(r) + '">💬 ¿Qué tal?</a>'
      : r.estado === "pendiente" ? '<a class="quick wa" target="_blank" rel="noopener" href="' + waPending(r) + '">💬 Escribir</a>' : "";
    return '<div class="res st-' + r.estado + (st.fresh && st.fresh[r.id] ? " fresh" : "") + '" data-id="' + r.id + '" tabindex="0">' +
      '<div class="time">' + r.hora + "<small>" + toHHMM(toMin(r.hora) + r.duracion) + "</small></div>" +
      '<div><div class="who">' + esc(r.nombre) + (r.primeraVisita ? '<span class="tag new">Primera visita</span>' : "") + "</div>" +
      '<div class="line"><span class="svcs">✦ ' + esc(svcNames(r.servicios)) + "</span></div>" +
      '<div class="line"><span class="who-staff"><i style="background:' + staffColor(r.profesional) + '"></i>' + esc(p ? short(p.nombre) : "Sin asignar") + (r.elegido ? " ★" : "") + "</span><span>⏱ " + dur(r.duracion) + "</span><span>" + (r.desde ? "desde " : "") + money(r.precio) + "</span>" +
      (r.telefono ? "<span>📞 " + esc(r.telefono) + "</span>" : "") + "</div></div>" +
      '<div class="tags"><span class="tag ' + r.estado + '">' + ESTADO[r.estado] + "</span>" + canalTag(r) + quick + "</div>" +
      (r.observaciones ? '<div class="obs' + (ALERT.test(r.observaciones) ? " alg" : "") + '">' + (ALERT.test(r.observaciones) ? "⚠️ " : "💬 ") + esc(r.observaciones) + "</div>" : "") +
      (r.notasInternas ? '<div class="obs">📝 ' + esc(r.notasInternas) + "</div>" : "") + "</div>";
  }
  function quickStatus(r, estado) {
    api("PUT", "/api/panel/citas/" + r.id, { estado: estado, forzar: true }).then(function (u) {
      toast(u.nombre + ": " + ESTADO[estado].toLowerCase() + (estado === "realizada" ? " · si el tratamiento lleva revisión o más sesiones, aparecerá en Seguimientos cuando toque" : ""));
      load(true);
    }).catch(function (e) { toast(e.error || "No se pudo cambiar"); });
  }
  $("#resList").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.classList.contains("res")) e.target.click(); });

  // Color fijo por profesional (para la lista y la agenda)
  var PALETTE = ["#b08d57", "#5b7fa6", "#6f9a7a", "#a5708f", "#7268a8", "#c27b5f", "#4f9a9a"];
  function staffColor(id) { var i = st.data.profesionales.findIndex(function (p) { return p.id === id; }); return i < 0 ? "#b0b7c1" : PALETTE[i % PALETTE.length]; }

  /* Agenda por profesional: filas = profesionales, columnas = 30 min; cada cita ocupa su duración */
  function renderOcc() {
    var d = st.data, box = $("#occ");
    if (!d.franjas.length) { box.innerHTML = '<p class="empty">Cerrado.</p>'; $("#occLegend").innerHTML = ""; return; }
    var cols = [];
    d.franjas.forEach(function (w, i) {
      var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); if (b <= a) b += 1440;
      if (i) cols.push({ gap: true });
      for (var t = a; t < b; t += 30) cols.push({ t: t });
    });
    var wd = weekday(d.fecha), live = d.citas.filter(function (r) { return ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1; });
    var rows = d.profesionales.filter(function (p) { return (p.activo && isPro(p)) || live.some(function (r) { return r.profesional === p.id; }); }).map(function (p) { return { id: p.id, p: p }; });
    if (live.some(function (r) { return !r.profesional && r.estado !== "pendiente"; })) rows.push({ id: null });
    var now = d.fecha === d.hoy ? toMin(d.ahora) : null;
    var html = '<table class="occ" style="table-layout:fixed"><colgroup><col style="width:150px">' + cols.map(function (c) { return '<col style="width:' + (c.gap ? 22 : 40) + 'px">'; }).join("") + "</colgroup><thead><tr><th></th>" +
      cols.map(function (c) { return c.gap ? '<th class="gaph">·</th>' : "<th>" + (c.t % 60 === 0 ? toHHMM(c.t).replace(":00", "h") : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (row) {
      var off = row.p && row.p.libre.indexOf(wd) > -1;
      html += '<tr class="' + (off ? "off" : "") + '"><th class="tname"><i style="background:' + staffColor(row.id) + '"></i>' + esc(row.p ? short(row.p.nombre) : "Sin asignar") + (off ? "<small>no trabaja</small>" : row.p ? "<small>" + esc(row.p.rol.split(/[·,]/)[0]) + "</small>" : "") + "</th>";
      cols.forEach(function (c) {
        if (c.gap) { html += '<td class="gap"></td>'; return; }
        var inner = "";
        live.forEach(function (r) {
          var t = toMin(r.hora);
          if (r.profesional !== row.id || (row.id === null && r.estado === "pendiente") || t < c.t || t >= c.t + 30) return;
          var span = r.duracion / 30, offp = (t - c.t) / 30;
          var cls = r.estado === "realizada" ? "realizada" : r.estado === "en_clinica" ? "en_clinica" : r.origen !== "manual" ? (r.canal === "formulario" ? "form" : "agente") : "confirmada";
          inner += '<div class="blk ' + cls + '" data-id="' + r.id + '" style="left:calc(' + offp * 100 + '% + 1px);width:calc(' + span * 100 + '% - 3px)" title="' +
            esc(r.hora + "–" + toHHMM(t + r.duracion) + " · " + r.nombre + " · " + svcNames(r.servicios)) + '"><b>' + esc(short(r.nombre)) + (r.primeraVisita ? " ✦" : "") + "</b> " + esc(svcNames(r.servicios)) + "</div>";
        });
        if (now != null && now >= c.t && now < c.t + 30) inner += '<div class="now" style="left:' + ((now - c.t) / 30 * 100) + '%"></div>';
        html += '<td class="' + (c.t % 60 === 0 ? "hour" : "") + '">' + inner + "</td>";
      });
      html += "</tr>";
    });
    box.innerHTML = html + "</tbody></table>";
    $$(".blk", box).forEach(function (b) { b.onclick = function () { openRes(d.citas.find(function (x) { return x.id === b.dataset.id; })); }; });
    $("#occLegend").innerHTML = '<span class="legend"><span><i class="lg form"></i>Formulario</span><span><i class="lg agente"></i>Asistente</span><span><i class="lg confirmada"></i>Manual</span><span><i class="lg en_clinica"></i>En clínica</span><span><i class="lg realizada"></i>Realizada</span><span>✦ primera visita</span></span>';
  }

  /* ---------- Modal de cita ---------- */
  var dlg = $("#resDlg"), F = $("#resForm"), editing = null, sugTimer = null, durTouched = false;
  $$("[data-close]", dlg).forEach(function (b) { b.onclick = function () { dlg.close(); }; });
  dlg.addEventListener("close", function () { load(true); });
  $("#newRes").onclick = function () { openRes(null); };

  $("#svcPick").innerHTML = CATS.map(function (c) {
    var items = c.items.filter(function (i) { return i.reservable !== false; }); if (!items.length) return "";
    return '<div class="svc-col"><span class="zl">' + esc(c.title.es) + "</span>" + items.map(function (i) {
      return '<label><input type="checkbox" value="' + i.id + '"> <span>' + esc(i.n.es) + "</span><small>" + dur(i.min) + " · " + (i.desde ? "desde " : "") + money(i.p) + (i.consulta ? " · valoración" : "") + "</small></label>";
    }).join("") + "</div>";
  }).join("");
  function selectedSvc() { return $$("#svcPick input:checked").map(function (i) { return i.value; }); }
  function svcSum(ids) { return ids.reduce(function (a, id) { var s = SVC[id]; a.min += s.min; a.p += s.p; a.desde = a.desde || !!s.desde; return a; }, { min: 0, p: 0, desde: false }); }

  function openRes(r, pre) {
    editing = r || null; durTouched = false;
    var d = st.data;
    F.reset(); $("#resWarn").hidden = true; $("#resErr").hidden = true;
    $("#resTitle").textContent = r ? r.nombre : pre ? "Cita para " + first(pre.nombre) : "Nueva cita";
    $("#resMeta").textContent = r ? (r.origen === "manual" ? "✍️ Creada a mano" : "Pedida por " + (CANAL[r.canal] || "internet")) + " el " + new Date(r.creada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) +
      (r.actualizada !== r.creada ? " · última modificación " + new Date(r.actualizada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) : "") + " · ref. " + r.codigo + (r.elegido ? " · el paciente eligió profesional ★" : "") : "Cita tomada por teléfono, en recepción o por otro canal.";
    $("select[name=profesional]", F).innerHTML = '<option value="auto">Automático (quien esté libre)</option>' + d.profesionales.filter(isPro).map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + (p.activo ? "" : " (inactivo)") + "</option>"; }).join("");
    var v = Object.assign({ fecha: d.fecha < d.hoy ? d.hoy : d.fecha, hora: "", servicios: [], duracion: "", nombre: "", telefono: "", email: "", primeraVisita: true, recordado: false, estado: "confirmada", observaciones: "", notasInternas: "", profesional: null }, r || pre || {});
    ["fecha", "hora", "duracion", "nombre", "telefono", "email", "estado", "observaciones", "notasInternas"].forEach(function (k) { F.elements[k].value = v[k] == null ? "" : v[k]; });
    F.elements.primeraVisita.checked = !!v.primeraVisita; F.elements.recordado.checked = !!v.recordado;
    F.elements.profesional.value = v.profesional && staff(v.profesional) ? v.profesional : "auto";
    $$("#svcPick input").forEach(function (i) { i.checked = v.servicios.indexOf(i.value) > -1; });
    if (r) durTouched = r.duracion !== svcSum(r.servicios).min;
    $("#resDelete").hidden = !r;
    var wa = $("#resWa"); wa.hidden = !(r && r.telefono && ["cancelada", "no_presentado"].indexOf(r.estado) < 0);
    if (!wa.hidden) { wa.href = waFor(r); wa.textContent = r.estado === "realizada" ? "💬 ¿Qué tal está?" : r.estado === "pendiente" ? "💬 Escribir al paciente" : "💬 Recordar cita"; }
    dlg.showModal(); $("#timeList").dataset.f = ""; fillTimes();
    refresh();
  }
  function refresh() {
    var ids = selectedSvc(), sum = svcSum(ids);
    if (!durTouched) F.elements.duracion.value = sum.min || "";
    var dm = +F.elements.duracion.value || sum.min;
    $("#svcTotal").innerHTML = ids.length ? "<b>" + ids.length + " tratamiento(s)</b> · " + dur(sum.min) + (dm !== sum.min ? " (ajustado a " + dur(dm) + ")" : "") + " · " + (sum.desde ? "desde " : "") + money(sum.p) +
      (F.elements.hora.value && dm ? " · termina a las " + toHHMM(toMin(F.elements.hora.value) + dm) : "") : "Marca uno o varios tratamientos.";
    var f = F.elements.fecha.value, h = F.elements.hora.value, sug = $("#suggest");
    if (!f || !h || !ids.length) { sug.textContent = "Indica fecha, hora y tratamientos para ver quién está libre."; markStaff(null); return; }
    if (F.elements.estado.value === "pendiente") sug.textContent = "Las valoraciones pendientes se pueden guardar sin profesional hasta confirmarlas.";
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () {
      api("POST", "/api/panel/sugerir", { fecha: f, hora: h, servicios: ids, duracion: dm, excluir: editing && editing.id }).then(function (x) {
        markStaff(x.libres);
        if (F.elements.estado.value === "pendiente") return;
        var sel = F.elements.profesional.value;
        sug.textContent = sel === "auto"
          ? (x.asignacion ? "Se asignará a " + x.asignacion.nombre + " (" + h + "–" + x.fin + ")." : "⚠️ Ningún profesional de esos tratamientos está libre a esa hora: elige a alguien a mano o guárdala sin asignar.")
          : (x.libres.indexOf(sel) > -1 ? "✓ " + sName(sel) + " está libre de " + h + " a " + x.fin + "." : "⚠️ " + sName(sel) + " no está libre, no trabaja ese día o no hace esos tratamientos.");
      }).catch(function () {});
    }, 250);
  }
  function markStaff(libres) {
    $$("select[name=profesional] option", F).forEach(function (o) {
      if (o.value === "auto") return;
      var p = staff(o.value);
      o.textContent = p.nombre + (p.activo ? "" : " (inactivo)") + (libres ? (libres.indexOf(o.value) > -1 ? " · libre" : " · no disponible") : "");
    });
  }
  ["fecha", "hora", "estado", "profesional"].forEach(function (k) { F.elements[k].addEventListener("change", function () { refresh(); if (k === "fecha") fillTimes(); }); });
  F.elements.duracion.addEventListener("input", function () { durTouched = true; refresh(); });
  $("#svcPick").addEventListener("change", function () { durTouched = false; refresh(); });
  function fillTimes() {
    var f = F.elements.fecha.value, tl = $("#timeList"); if (!f || tl.dataset.f === f) return; tl.dataset.f = f;
    api("GET", "/api/panel/estado?fecha=" + f).then(function (x) { st.dayCache[f] = x.citas; tl.innerHTML = x.horas.map(function (h) { return "<option>" + h + "</option>"; }).join(""); });
  }

  F.addEventListener("submit", function (e) { e.preventDefault(); saveRes(false); });
  function saveRes(forzar) {
    var el = F.elements, err = $("#resErr"), ids = selectedSvc();
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (!el.fecha.value || !el.hora.value) return fail("Completa fecha y hora.");
    if (!ids.length) return fail("Marca al menos un tratamiento.");
    if (el.nombre.value.trim().split(/\s+/).length < 2) return fail("Pon el nombre y al menos un apellido.");
    if (el.telefono.value.replace(/\D/g, "").length < 9) return fail("El teléfono es obligatorio (9 dígitos o más).");
    err.hidden = true;
    var body = { fecha: el.fecha.value, hora: el.hora.value, servicios: ids, duracion: +el.duracion.value || svcSum(ids).min, nombre: el.nombre.value.trim(), telefono: el.telefono.value.trim(), email: el.email.value.trim(),
      primeraVisita: el.primeraVisita.checked, recordado: el.recordado.checked,
      estado: el.estado.value, profesional: el.profesional.value, observaciones: el.observaciones.value.trim(), notasInternas: el.notasInternas.value.trim(), forzar: forzar };
    if (editing && body.profesional === "auto" && editing.profesional && ["fecha", "hora", "duracion"].every(function (k) { return String(body[k]) === String(editing[k]); }) && JSON.stringify(ids) === JSON.stringify(editing.servicios)) body.profesional = editing.profesional;
    var req = editing ? api("PUT", "/api/panel/citas/" + editing.id, body) : api("POST", "/api/panel/citas", body);
    $("#resSave").disabled = true;
    req.then(function (r) {
      toast((editing ? "Cita actualizada: " : "Cita creada: ") + r.nombre + " · " + dayName(r.fecha, { weekday: "short", day: "numeric" }) + " " + r.hora + " · " + sName(r.profesional));
      st.dayCache = {}; st.fecha = r.fecha; dlg.close();
    }).catch(function (x) {
      if (x.status === 409 && x.code) {
        var w = $("#resWarn"); w.hidden = false;
        w.innerHTML = "⚠️ " + esc(x.error) + '<br><button type="button" class="btn sm" id="forceSave">' + (x.code === "sin_profesional" ? "Guardar sin asignar" : "Guardar igualmente") + "</button>";
        $("#forceSave").onclick = function () { w.hidden = true; saveRes(true); };
      } else fail(x.error || "No se pudo guardar.");
    }).then(function () { $("#resSave").disabled = false; });
  }
  $("#resDelete").onclick = function () {
    if (!editing || !confirm("¿Eliminar definitivamente la cita de " + editing.nombre + "? Si solo quieres anularla, cambia el estado a Cancelada.")) return;
    api("DELETE", "/api/panel/citas/" + editing.id).then(function () { toast("Cita eliminada"); st.dayCache = {}; dlg.close(); }).catch(function (x) { toast(x.error || "No se pudo eliminar"); });
  };

  /* ---------- Equipo ---------- */
  var SF = $("#staffForm");
  $("#catChecks").innerHTML = CATS.map(function (c) { return '<label class="chk"><input type="checkbox" name="cats" value="' + c.id + '"> ' + esc(c.title.es) + "</label>"; }).join("");
  $("#dayChecks").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<label class="chk"><input type="checkbox" name="libre" value="' + i + '"> ' + DAYS[i] + "</label>"; }).join("");
  function renderStaff() {
    var d = st.data, act = d.profesionales.filter(function (p) { return p.activo && isPro(p); });
    $("#staffSum").innerHTML = kpi("Profesionales activos", act.length, d.profesionales.length - act.length ? (d.profesionales.length - act.length) + " más en recepción o inactivos" : "todos activos") +
      CATS.map(function (c) { var n = act.filter(function (p) { return p.cats.indexOf(c.id) > -1; }).length; return kpi(c.title.es, n, n === 1 ? "profesional lo hace" : "profesionales lo hacen"); }).join("");
    $("#staffList").innerHTML = d.profesionales.length ? '<div class="tgrid">' + d.profesionales.map(function (p) {
      var hoy = (st.dayCache[d.fecha] || []).filter(function (r) { return r.profesional === p.id && (ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1); }).length;
      return '<div class="tcard' + (p.activo ? "" : " off") + '"><div class="tn"><span><i style="background:' + staffColor(p.id) + '"></i>' + esc(p.nombre) + "</span>" + (p.activo ? "" : '<span class="tag">inactivo</span>') + (isPro(p) ? "" : '<span class="tag">sin citas</span>') + '</div><div class="seats">' + esc(p.rol || "—") +
        (p.libre.length ? " · no trabaja los " + p.libre.map(function (x) { return DAYS_L[x]; }).join(" y ") : "") + (isPro(p) ? " · " + hoy + " paciente" + (hoy === 1 ? "" : "s") + " el " + dayName(d.fecha, { weekday: "short", day: "numeric" }) : "") + "</div>" +
        '<div class="chips">' + p.cats.map(function (c) { return "<span>" + esc(catTitle(c)) + "</span>"; }).join("") + "</div>" +
        '<div class="acts"><button type="button" data-a="edit" data-id="' + p.id + '">Editar</button><button type="button" data-a="toggle" data-id="' + p.id + '">' + (p.activo ? "Desactivar" : "Activar") + '</button><button type="button" class="del" data-a="del" data-id="' + p.id + '">Borrar</button></div></div>';
    }).join("") + "</div>" : '<p class="empty">Aún no hay nadie en el equipo.</p>';
    $$("#staffList button").forEach(function (b) {
      b.onclick = function () {
        var p = staff(b.dataset.id);
        if (b.dataset.a === "edit") editStaff(p);
        else if (b.dataset.a === "toggle") api("PUT", "/api/panel/profesionales/" + p.id, { activo: !p.activo }).then(function () { load(true); });
        else if (confirm("¿Borrar a " + p.nombre + " del equipo?")) api("DELETE", "/api/panel/profesionales/" + p.id).then(function () { toast(p.nombre + " borrado/a"); load(true); }).catch(function (x) { toast(x.error || "No se pudo borrar"); });
      };
    });
  }
  function editStaff(p) {
    SF.reset(); $("#staffErr").hidden = true;
    $("#staffFormTitle").textContent = p ? "Editar a " + p.nombre.replace(/^Dra?\.\s*/, "").split(" ")[0] : "Añadir persona";
    $("#staffCancel").hidden = !p;
    SF.elements.id.value = p ? p.id : "";
    if (p) {
      SF.elements.nombre.value = p.nombre; SF.elements.rol.value = p.rol || ""; SF.elements.activo.checked = p.activo;
      $$("input[name=cats]", SF).forEach(function (i) { i.checked = p.cats.indexOf(i.value) > -1; });
      $$("input[name=libre]", SF).forEach(function (i) { i.checked = p.libre.indexOf(+i.value) > -1; });
      SF.elements.nombre.focus();
    }
  }
  $("#staffCancel").onclick = function () { editStaff(null); };
  SF.addEventListener("submit", function (e) {
    e.preventDefault();
    var body = { nombre: SF.elements.nombre.value, rol: SF.elements.rol.value, activo: SF.elements.activo.checked,
      cats: $$("input[name=cats]:checked", SF).map(function (i) { return i.value; }), libre: $$("input[name=libre]:checked", SF).map(function (i) { return +i.value; }) }, id = SF.elements.id.value;
    (id ? api("PUT", "/api/panel/profesionales/" + id, body) : api("POST", "/api/panel/profesionales", body)).then(function (p) { toast((id ? "Datos guardados: " : "Añadido/a al equipo: ") + p.nombre); editStaff(null); load(true); })
      .catch(function (x) { var er = $("#staffErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });

  /* ---------- Ajustes ---------- */
  var SETF = $("#settingsForm"), settingsDirty = false;
  SETF.addEventListener("input", function () { settingsDirty = true; });
  function renderSettings() { if (settingsDirty) return; Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) SETF.elements[k].value = st.data.ajustes[k]; }); }
  SETF.addEventListener("submit", function (e) {
    e.preventDefault(); var b = {};
    Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) b[k] = +SETF.elements[k].value; });
    api("PUT", "/api/panel/ajustes", b).then(function () { settingsDirty = false; $("#settingsErr").hidden = true; toast("Ajustes guardados"); load(true); })
      .catch(function (x) { var er = $("#settingsErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });
  $("#resetDemo").onclick = function () {
    if (!confirm("Se borrarán todas las citas y el equipo actuales y se cargarán los datos de ejemplo. ¿Continuar?")) return;
    api("POST", "/api/panel/reset-demo").then(function () { toast("Datos de demo restablecidos"); st.dayCache = {}; settingsDirty = false; st.fecha = null; load(true); });
  };

  /* ---------- Inicio ---------- */
  if (pin) api("POST", "/api/panel/login").then(start).catch(logout); else logout();
})();
