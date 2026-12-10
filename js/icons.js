/* Iconos en línea (SVG) usados en la web. window.ICON("face", 24) devuelve el SVG como texto. */
(function () {
  var P = {
    face: '<path d="M12 3c-3.9 0-6.5 3-6.5 7.2 0 4.6 2.9 8.8 6.5 10.3 3.6-1.5 6.5-5.7 6.5-10.3C18.5 6 15.9 3 12 3z"/><path d="M9.3 10.5h.01M14.7 10.5h.01"/><path d="M10 15c1.2.8 2.8.8 4 0"/>',
    syringe: '<path d="m18 2.5 3.5 3.5M19.7 4.3l-4 4"/><path d="m16.5 6.5 1 1-9.8 9.8-3.2.7.7-3.2z"/><path d="m11.5 8.5 4 4M9.5 10.5l1.5 1.5M7.5 12.5l1.5 1.5"/><path d="M4.2 19.8 2.5 21.5"/>',
    laser: '<path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8"/><circle cx="12" cy="12" r="2.6"/>',
    body: '<circle cx="12" cy="4.5" r="2"/><path d="M8 21c.5-4 .5-7-.5-10.5C9 9.6 10.4 9 12 9s3 .6 4.5 1.5C15.5 14 15.5 17 16 21"/><path d="M7.5 10.5 5 14M16.5 10.5 19 14"/>',
    hair: '<path d="M5 20c0-8 2.5-16 7-16s7 8 7 16"/><path d="M9 20c0-6 1-11 3-13M15 20c0-6-1-11-3-13"/>',
    consult: '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M5 3h2M13 3h2"/><path d="M10 13v2.5a5 5 0 0 0 10 0V13"/><circle cx="20" cy="11" r="2"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    sparkle: '<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z"/><path d="M19 15.5c.2 1.4 1 2.2 2.5 2.5-1.4.3-2.3 1.1-2.5 2.5-.2-1.4-1.1-2.2-2.5-2.5 1.4-.3 2.3-1.1 2.5-2.5z"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 15-14-.5 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 10-8.5"/>',
    user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.2-4 4-6 7.5-6s6.3 2 7.5 6"/>',
    drop: '<path d="M12 3s-5.5 6.2-5.5 10.2A5.5 5.5 0 0 0 12 18.7a5.5 5.5 0 0 0 5.5-5.5C17.5 9.2 12 3 12 3z"/><path d="M9.5 13.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    badge: '<circle cx="12" cy="9" r="5.5"/><path d="m9 14-2 7 5-2.5 5 2.5-2-7"/><path d="m10 9 1.4 1.4L14 8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a1.6 1.6 0 0 1-1.7 1.5A16.5 16.5 0 0 1 3.5 5.2 1.6 1.6 0 0 1 5 3.5z"/>',
    whatsapp: '<path d="M20 12a8 8 0 0 1-11.7 7.1L4 20.5l1.4-4.2A8 8 0 1 1 20 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-1-.9.8c-1-.4-1.8-1.2-2.2-2.2l.8-.9-1-1.8z"/>',
    chat: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2 2M14 9l2 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
  };
  window.ICON = function (name, size, sw) {
    return '<svg aria-hidden="true" width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || "") + "</svg>";
  };
  // Pinta los iconos declarados en el HTML con data-icon="nombre" (y data-size opcional)
  document.querySelectorAll("[data-icon]").forEach(function (el) { el.innerHTML = window.ICON(el.dataset.icon, +el.dataset.size || 22) + el.innerHTML; });
})();
