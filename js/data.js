/* ============================================================
   DATOS DE LA CLÍNICA — edita SOLO este archivo para cambiar
   contacto, horarios, tratamientos, equipo, galería y políticas.
   Lo usan la web, el formulario de cita, el asistente (servidor) y el panel.
   TODO: todos los datos son FICTICIOS de ejemplo.
   ============================================================ */
window.SITE = {
  name: "Nácar",
  fullName: "Nácar Clínica Estética",
  tagline: { es: "Medicina estética y tratamientos de piel en Madrid", en: "Aesthetic medicine and skin treatments in Madrid" },
  kind: "Clínica de medicina estética",
  priceRange: "€€",
  phone: "+34 910 000 000",            // TODO: teléfono real
  phoneDisplay: "910 00 00 00",
  whatsapp: "34600000000",             // TODO: número del asistente, sin + ni espacios
  whatsappDisplay: "+34 600 00 00 00",
  email: "citas@nacarclinica.example", // TODO
  address: { street: "Calle de Jorge Juan, 31", postalCode: "28001", city: "Madrid", region: "Comunidad de Madrid", country: "ES", area: "Barrio de Salamanca" },
  geo: { lat: 40.4237, lng: -3.6829 },
  mapQuery: "Calle de Jorge Juan 31, 28001 Madrid",
  url: "https://www.nacarclinica.example",  // TODO: dominio real
  since: 2012,
  registroSanitario: "CS-00000 (ficticio)",  // TODO: nº de registro de centro sanitario (obligatorio en la publicidad)
  social: { instagram: "https://instagram.com/nacarclinica", tiktok: "https://tiktok.com/@nacarclinica", facebook: "https://facebook.com/nacarclinica" },
  // dias: 0 = domingo ... 6 = sábado. slots vacío = cerrado. Dos franjas = horario partido.
  hours: [
    { days: { es: "Lunes – Viernes", en: "Monday – Friday" }, dias: [1, 2, 3, 4, 5], slots: ["10:00–20:30"] },
    { days: { es: "Sábado", en: "Saturday" }, dias: [6], slots: ["10:00–14:00"] },
    { days: { es: "Domingo", en: "Sunday" }, dias: [0], slots: [] }
  ],
  // Compromisos (portada)
  perks: [
    { t: { es: "Primera valoración gratuita", en: "Free first assessment" }, d: { es: "Estudiamos tu caso con el médico y te damos un plan y un precio cerrados. Sin compromiso.", en: "A doctor studies your case and gives you a clear plan and a fixed price. No commitment." }, i: "consult" },
    { t: { es: "Médicos colegiados", en: "Registered doctors" }, d: { es: "Los tratamientos médicos los hace siempre un médico. Centro sanitario autorizado.", en: "Medical treatments are always performed by a doctor. Licensed healthcare centre." }, i: "shield" },
    { t: { es: "Productos certificados", en: "Certified products" }, d: { es: "Solo productos sanitarios autorizados y trazables: te damos la etiqueta de lo que te aplicamos.", en: "Only approved, traceable medical products: you get the label of what we use." }, i: "badge" },
    { t: { es: "Revisión incluida", en: "Follow-up included" }, d: { es: "Revisión gratuita a los 15 días en inyectables y seguimiento por WhatsApp.", en: "Free check-up after 15 days for injectables and follow-up on WhatsApp." }, i: "heart" }
  ],
  // Franja que se desliza (sellos de confianza)
  highlights: [
    { es: "Valoración gratuita", en: "Free assessment" }, { es: "Médicos colegiados", en: "Registered doctors" }, { es: "Resultados naturales", en: "Natural results" },
    { es: "Láser de diodo de última generación", en: "Latest-generation diode laser" }, { es: "Productos con marcado CE", en: "CE-marked products" },
    { es: "Financiación sin intereses", en: "Interest-free financing" }, { es: "Revisión a los 15 días", en: "15-day check-up" }, { es: "Centro sanitario autorizado", en: "Licensed healthcare centre" }
  ],
  // Políticas: las usan el asistente (para responder) y las preguntas frecuentes de la web
  policies: [
    { q: { es: "¿La primera valoración tiene coste?", en: "Does the first assessment cost anything?" },
      a: { es: "No. La primera valoración con el médico es gratuita y sin compromiso: estudiamos tu caso, te explicamos qué opciones tienes (también si no necesitas nada) y te damos un presupuesto cerrado.", en: "No. Your first assessment with the doctor is free and with no commitment: we study your case, explain your options (including if you don't need anything) and give you a fixed quote." } },
    { q: { es: "¿Duele? ¿Podré hacer vida normal después?", en: "Does it hurt? Can I go back to normal life afterwards?" },
      a: { es: "La mayoría de tratamientos son muy llevaderos: usamos anestesia tópica o frío cuando hace falta. Los marcados como «sin tiempo de recuperación» te permiten volver a tu rutina al momento; en inyectables puede haber una leve rojez o hinchazón uno o dos días.", en: "Most treatments are very tolerable: we use topical anaesthetic or cooling when needed. Those marked 'no downtime' let you get back to your routine straight away; injectables may cause slight redness or swelling for a day or two." } },
    { q: { es: "¿Cuándo se ven los resultados y cuánto duran?", en: "When will I see results and how long do they last?" },
      a: { es: "Depende del tratamiento: las arrugas de expresión se suavizan en 7–10 días y el efecto dura unos 4–6 meses; el ácido hialurónico es inmediato y dura de 9 a 12 meses; el láser y los tratamientos de piel necesitan varias sesiones. El médico te lo explica en la valoración.", en: "It depends on the treatment: expression lines soften in 7–10 days and last about 4–6 months; hyaluronic acid is immediate and lasts 9 to 12 months; laser and skin treatments need several sessions. The doctor explains it during the assessment." } },
    { q: { es: "¿Quién realiza los tratamientos?", en: "Who performs the treatments?" },
      a: { es: "Los tratamientos inyectables y de medicina capilar los realiza siempre un médico colegiado. El láser lo aplica personal sanitario formado y los tratamientos faciales y corporales, esteticistas tituladas.", en: "Injectable and hair-medicine treatments are always performed by a registered doctor. Laser is applied by trained healthcare staff, and facial and body treatments by qualified beauticians." } },
    { q: { es: "¿Hay tratamientos que no pueda hacerme?", en: "Are there treatments I can't have?" },
      a: { es: "Algunos no se recomiendan durante el embarazo o la lactancia, con ciertas medicaciones o con la piel bronceada (láser). No hace falta que nos lo cuentes por aquí: el médico lo revisa contigo en la consulta antes de empezar.", en: "Some aren't recommended during pregnancy or breastfeeding, with certain medications or on tanned skin (laser). You don't need to tell us here: the doctor reviews it with you before starting." } },
    { q: { es: "¿Puedo cancelar o cambiar la cita?", en: "Can I cancel or change my appointment?" },
      a: { es: "Sí, sin coste, por el asistente, por WhatsApp o llamando. Te pedimos que avises con al menos 24 horas para poder ofrecer el hueco a otra persona.", en: "Yes, free of charge, via the assistant, WhatsApp or by phone. Please let us know at least 24 hours in advance so we can offer the slot to someone else." } },
    { q: { es: "¿Cómo puedo pagar? ¿Hay bonos o financiación?", en: "How can I pay? Are there packs or financing?" },
      a: { es: "Tarjeta, Bizum o efectivo. Los tratamientos por sesiones tienen bonos con descuento y ofrecemos financiación hasta 12 meses sin intereses en tratamientos de más de 300 €.", en: "Card, Bizum or cash. Session-based treatments have discounted packs, and we offer up to 12 months' interest-free financing on treatments over €300." } }
  ]
};

/* Etiquetas de los tratamientos (se muestran en la lista de precios y sirven de filtro) */
window.TAGS = {
  medico:     { es: "Lo realiza un médico", en: "Performed by a doctor", i: "⚕" },
  sinbaja:    { es: "Sin tiempo de recuperación", en: "No downtime", i: "✓" },
  bono:       { es: "Bonos de sesiones", en: "Session packs", i: "↻" },
  rapido:     { es: "Express", en: "Express", i: "⏱" },
  valoracion: { es: "Valoración médica previa", en: "Medical assessment first", i: "✎" }
};

/* EQUIPO. id: identificador fijo (lo usan el panel y el asistente) · cats: categorías de tratamientos que hace
   (sin cats = no recibe citas, p. ej. coordinación) · img: foto · libre: días que no trabaja (0 = domingo … 6 = sábado)
   TODO: nombres, fotos, títulos y nº de colegiado reales */
window.TEAM = [
  { id: "salas", name: "Dra. Elena Salas", role: { es: "Directora médica · Medicina estética", en: "Medical director · Aesthetic medicine" }, img: "1559839734-2b71ea197ec2",
    bio: { es: "Máster en Medicina Estética. 15 años buscando el resultado que no se nota: el que te hace parecer tú, descansada.", en: "Master's in Aesthetic Medicine. 15 years seeking results that don't show: the ones that make you look like you, well rested." },
    cats: ["valoracion", "inyectables", "capilar"], libre: [6] },
  { id: "moreno", name: "Dr. Adrián Moreno", role: { es: "Médico estético · capilar y láser", en: "Aesthetic doctor · hair & laser" }, img: "1612349317150-e413f6a5b16d",
    bio: { es: "Especialista en medicina capilar, rejuvenecimiento facial y láser médico.", en: "Specialist in hair medicine, facial rejuvenation and medical laser." },
    cats: ["valoracion", "inyectables", "capilar", "laser"], libre: [1] },
  { id: "nuria", name: "Nuria Campos", role: { es: "Enfermera · láser y corporal", en: "Nurse · laser & body" }, img: "1580489944761-15a19d654956",
    bio: { es: "Enfermera con formación avanzada en láser. Precisa, cercana y obsesionada con tu comodidad.", en: "Nurse with advanced laser training. Precise, warm and obsessed with your comfort." },
    cats: ["laser", "corporal", "facial"], libre: [] },
  { id: "carla", name: "Carla Ibáñez", role: { es: "Esteticista · facial y corporal", en: "Beautician · face & body" }, img: "1544005313-94ddf0286df2",
    bio: { es: "Diagnóstico de piel, higienes, peelings y tratamientos corporales. Tu piel, a medida.", en: "Skin analysis, facials, peels and body treatments. Your skin, tailor-made." },
    cats: ["facial", "corporal"], libre: [6] },
  { id: "marta", name: "Marta Gil", role: { es: "Coordinadora de pacientes", en: "Patient coordinator" }, img: "1531123897727-8f129e1688ce",
    bio: { es: "Te recibe, organiza tus sesiones y te recuerda tus revisiones. Tu persona de contacto.", en: "Welcomes you, organises your sessions and reminds you of your check-ups. Your point of contact." },
    cats: [], libre: [] }
];

// Imágenes de ejemplo (Unsplash). Acepta un id de Unsplash o una ruta propia (p. ej. "img/clinica.webp")
window.IMG = (id, w) => /[\/.]/.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=75&w=${w || 1200}`;
window.HERO_IMG = "1552693673-1bf958298935";
window.STUDIO_IMG = "1560750588-73207b1ef5b8";
window.GALLERY = [
  { id: "1560750588-73207b1ef5b8", alt: { es: "Zona de espera", en: "Waiting lounge" }, tall: true },
  { id: "1570172619644-dfd03ed5d881", alt: { es: "Tratamiento facial", en: "Facial treatment" } },
  { id: "1576671081837-49000212a370", alt: { es: "Productos trazables", en: "Traceable products" } },
  { id: "1608571423902-eed4a5ad8108", alt: { es: "Sérums a medida", en: "Tailored serums" }, tall: true },
  { id: "1600428877878-1a0fd85beda8", alt: { es: "Ritual facial", en: "Facial ritual" } },
  { id: "1616394584738-fc6e612e71b9", alt: { es: "Higiene facial", en: "Deep-cleansing facial" } },
  { id: "1620733723572-11c53f73a416", alt: { es: "Cabina de tratamiento", en: "Treatment room" }, tall: true },
  { id: "1590439471364-192aa70c0b53", alt: { es: "Detalles que cuidan", en: "Thoughtful details" } }
];

window.REVIEWS = [  // TODO: sustituir por reseñas reales (con permiso/cita de la fuente)
  { text: { es: "Ejemplo de reseña: la doctora me dijo que no necesitaba relleno y que con mesoterapia bastaba. Esa honestidad es la razón por la que vuelvo.", en: "Sample review: the doctor told me I didn't need filler and mesotherapy would do. That honesty is why I keep coming back." }, who: "Paciente de ejemplo", trat: "Mesoterapia facial", stars: 5 },
  { text: { es: "Ejemplo de reseña: reservé por la web un domingo por la noche y el martes ya tenía mi primera sesión de láser. Me recordaron la cita por WhatsApp.", en: "Sample review: booked online on a Sunday night and had my first laser session on Tuesday. They reminded me on WhatsApp." }, who: "Paciente de ejemplo", trat: "Depilación láser", stars: 5 },
  { text: { es: "Ejemplo de reseña: resultado súper natural. Nadie sabe qué me he hecho, solo me dicen que se me ve descansada.", en: "Sample review: super natural result. Nobody knows what I've had done, they just say I look rested." }, who: "Paciente de ejemplo", trat: "Arrugas de expresión", stars: 5 }
];

/* TRATAMIENTOS.
   id: identificador fijo (lo usan el asistente, el formulario y el panel; no lo cambies si ya hay citas)
   p: precio en € · desde: true si el precio es "desde" (depende de la zona o del producto) · min: tiempo de cabina en minutos (bloquea al profesional)
   tags: claves de TAGS · img: foto · star: destacado
   consulta: true → no se confirma al momento: queda como solicitud y la clínica llama para la valoración
   revision: días tras los que se ofrece una revisión (aparece en "Seguimientos" del panel)
   sesion: días recomendados hasta la siguiente sesión (también en "Seguimientos")
   reservable: false → no se reserva
   Cada categoría: id, title, intro, img, icon. TODO: precios y duraciones reales. */
window.SERVICES = [
  { id: "valoracion", icon: "consult", title: { es: "Primera visita", en: "First visit" }, img: "1631217868264-e5b90bb7e133",
    intro: { es: "Empieza por aquí. El médico estudia tu caso, te escucha y te propone un plan realista. Gratis y sin compromiso.", en: "Start here. The doctor studies your case, listens and suggests a realistic plan. Free and with no commitment." }, items: [
    { id: "valoracion-medica", n: { es: "Valoración médico-estética", en: "Aesthetic medical assessment" }, d: { es: "Estudio facial o corporal con el médico, plan personalizado y presupuesto cerrado.", en: "Facial or body assessment with the doctor, personalised plan and fixed quote." }, p: 0, min: 30, tags: ["medico", "rapido"], img: "1631217868264-e5b90bb7e133", star: true },
    { id: "revision", n: { es: "Revisión de tratamiento", en: "Treatment check-up" }, d: { es: "Control del resultado y, si hace falta, pequeño retoque incluido (a los 15 días de tu tratamiento).", en: "Result check and, if needed, small touch-up included (15 days after your treatment)." }, p: 0, min: 15, tags: ["medico", "rapido"] }
  ]},
  { id: "facial", icon: "face", title: { es: "Tratamientos faciales", en: "Facial treatments" }, img: "1570172619644-dfd03ed5d881",
    intro: { es: "Piel limpia, luminosa y uniforme. Protocolos personalizados tras analizar tu piel, sin tiempo de recuperación.", en: "Clean, luminous, even skin. Personalised protocols after analysing your skin, with no downtime." }, items: [
    { id: "diagnostico-piel", n: { es: "Diagnóstico de piel con análisis digital", en: "Digital skin analysis" }, d: { es: "Medimos hidratación, manchas y poros y te decimos qué necesita tu piel (y qué no).", en: "We measure hydration, spots and pores and tell you what your skin needs (and what it doesn't)." }, p: 0, min: 30, tags: ["rapido"] },
    { id: "higiene-facial", n: { es: "Higiene facial profunda", en: "Deep-cleansing facial" }, d: { es: "Limpieza, extracción, peeling suave, mascarilla y masaje. Piel nueva en una hora.", en: "Cleansing, extraction, gentle peel, mask and massage. New skin in an hour." }, p: 65, min: 60, tags: ["sinbaja"], img: "1616394584738-fc6e612e71b9", star: true },
    { id: "hidrodermoabrasion", n: { es: "Hidrodermoabrasión con vitaminas", en: "Hydradermabrasion with vitamins" }, d: { es: "Limpia, exfolia e hidrata en profundidad con sérums. Efecto «buena cara» inmediato.", en: "Deep cleanses, exfoliates and hydrates with serums. Instant 'glow' effect." }, p: 110, min: 60, tags: ["sinbaja"], img: "1600428877878-1a0fd85beda8", star: true },
    { id: "peeling", n: { es: "Peeling químico", en: "Chemical peel" }, d: { es: "Ácidos adaptados a tu piel para manchas, acné o luminosidad. Incluye pauta para casa.", en: "Acids tailored to your skin for spots, acne or radiance. Home routine included." }, p: 90, desde: true, min: 45, tags: ["bono"], sesion: 21 },
    { id: "microneedling", n: { es: "Microneedling con vitaminas", en: "Microneedling with vitamins" }, d: { es: "Estimula el colágeno: poros, textura y marcas de acné.", en: "Stimulates collagen: pores, texture and acne marks." }, p: 150, min: 60, tags: ["bono"], sesion: 30 },
    { id: "radiofrecuencia-facial", n: { es: "Radiofrecuencia facial", en: "Facial radiofrequency" }, d: { es: "Calor que reafirma óvalo y cuello. Agradable y sin agujas.", en: "Heat that firms the jawline and neck. Pleasant and needle-free." }, p: 80, min: 45, tags: ["sinbaja", "bono"], sesion: 14 }
  ]},
  { id: "inyectables", icon: "syringe", title: { es: "Medicina estética", en: "Aesthetic medicine" }, img: "1576671081837-49000212a370",
    intro: { es: "Tratamientos inyectables siempre realizados por médico. Si es tu primera vez, la valoración se hace en la misma cita.", en: "Injectable treatments always performed by a doctor. If it's your first time, the assessment is done in the same appointment." }, items: [
    { id: "arrugas", n: { es: "Arrugas de expresión", en: "Expression lines" }, d: { es: "Frente, entrecejo y patas de gallo con neuromodulador. Efecto natural en 7–10 días y revisión incluida.", en: "Forehead, frown lines and crow's feet with neuromodulator. Natural effect in 7–10 days, check-up included." }, p: 290, min: 30, tags: ["medico", "rapido"], img: "1512290923902-8a9f81dc236c", star: true, revision: 15 },
    { id: "labios", n: { es: "Labios: hidratación o volumen", en: "Lips: hydration or volume" }, d: { es: "Ácido hialurónico para definir, hidratar o dar volumen. Siempre proporcionado.", en: "Hyaluronic acid to define, hydrate or add volume. Always in proportion." }, p: 290, desde: true, min: 45, tags: ["medico"], img: "1616683693504-3ea7e9ad6fec", star: true, revision: 15 },
    { id: "ojeras", n: { es: "Relleno de ojeras", en: "Tear-trough filler" }, d: { es: "Suaviza el surco y la mirada cansada.", en: "Softens the tear trough and tired look." }, p: 350, desde: true, min: 45, tags: ["medico"], revision: 15 },
    { id: "mesoterapia-facial", n: { es: "Mesoterapia facial", en: "Facial mesotherapy" }, d: { es: "Vitaminas y ácido hialurónico para una piel hidratada y luminosa.", en: "Vitamins and hyaluronic acid for hydrated, radiant skin." }, p: 150, min: 30, tags: ["medico", "bono", "rapido"], img: "1576426863848-c21f53c60b19", sesion: 21 },
    { id: "perfilado", n: { es: "Perfilado facial", en: "Facial contouring" }, d: { es: "Pómulos, mandíbula y mentón con ácido hialurónico.", en: "Cheekbones, jawline and chin with hyaluronic acid." }, p: 390, desde: true, min: 60, tags: ["medico", "valoracion"], consulta: true },
    { id: "rinomodelacion", n: { es: "Rinomodelación sin cirugía", en: "Non-surgical nose reshaping" }, d: { es: "Corrige pequeñas irregularidades del dorso de la nariz.", en: "Corrects small irregularities of the nose bridge." }, p: 450, desde: true, min: 45, tags: ["medico", "valoracion"], consulta: true },
    { id: "bioestimuladores", n: { es: "Bioestimuladores de colágeno", en: "Collagen biostimulators" }, d: { es: "Mejoran firmeza y calidad de la piel de forma progresiva.", en: "Gradually improve firmness and skin quality." }, p: 350, desde: true, min: 45, tags: ["medico", "valoracion"], consulta: true },
    { id: "hilos", n: { es: "Hilos tensores", en: "Thread lift" }, d: { es: "Efecto lifting sin cirugía en óvalo y cuello.", en: "Non-surgical lifting effect on jawline and neck." }, p: 600, desde: true, min: 60, tags: ["medico", "valoracion"], consulta: true }
  ]},
  { id: "laser", icon: "laser", title: { es: "Láser y fotodepilación", en: "Laser & hair removal" }, img: "1509967419530-da38b4704bc6",
    intro: { es: "Láser de diodo para todo tipo de piel y luz pulsada para manchas y rojeces. Bonos con descuento.", en: "Diode laser for every skin type and IPL for spots and redness. Discounted packs." }, items: [
    { id: "laser-axilas", n: { es: "Depilación láser: axilas", en: "Laser hair removal: underarms" }, d: { es: "Sesión rápida y casi indolora.", en: "Quick, almost painless session." }, p: 39, min: 30, tags: ["bono", "rapido"], sesion: 42 },
    { id: "laser-ingles", n: { es: "Depilación láser: ingles", en: "Laser hair removal: bikini line" }, d: { es: "Ingles normales o brasileñas.", en: "Standard or Brazilian." }, p: 49, min: 30, tags: ["bono", "rapido"], sesion: 42 },
    { id: "laser-piernas", n: { es: "Depilación láser: piernas completas", en: "Laser hair removal: full legs" }, d: { es: "Piernas completas con láser de diodo y frío integrado.", en: "Full legs with diode laser and built-in cooling." }, p: 149, min: 60, tags: ["bono"], img: "1509967419530-da38b4704bc6", star: true, sesion: 42 },
    { id: "laser-facial", n: { es: "Depilación láser: labio y mentón", en: "Laser hair removal: lip & chin" }, d: { es: "Zona facial femenina.", en: "Female facial area." }, p: 35, min: 30, tags: ["bono", "rapido"], sesion: 35 },
    { id: "laser-hombre", n: { es: "Depilación láser hombre: espalda u hombros", en: "Men's laser: back or shoulders" }, d: { es: "Una zona grande por sesión.", en: "One large area per session." }, p: 119, min: 45, tags: ["bono"], sesion: 42 },
    { id: "ipl-manchas", n: { es: "Fotorrejuvenecimiento IPL", en: "IPL photorejuvenation" }, d: { es: "Manchas solares, rojeces y tono irregular.", en: "Sun spots, redness and uneven tone." }, p: 150, min: 45, tags: ["bono"], sesion: 30 }
  ]},
  { id: "corporal", icon: "body", title: { es: "Corporal", en: "Body" }, img: "1606902965551-dce093cda6e7",
    intro: { es: "Grasa localizada, flacidez y retención de líquidos con tecnología, sin cirugía y sin tiempo de recuperación.", en: "Stubborn fat, sagging and fluid retention with technology, no surgery and no downtime." }, items: [
    { id: "criolipolisis", n: { es: "Criolipólisis (1 zona)", en: "Cryolipolysis (1 area)" }, d: { es: "Elimina grasa localizada con frío. Abdomen, flancos, muslos o papada.", en: "Removes stubborn fat with cold. Abdomen, flanks, thighs or double chin." }, p: 290, desde: true, min: 90, tags: ["sinbaja"], img: "1606902965551-dce093cda6e7", star: true, sesion: 60 },
    { id: "radiofrecuencia-corporal", n: { es: "Radiofrecuencia corporal", en: "Body radiofrequency" }, d: { es: "Reafirma brazos, abdomen o piernas.", en: "Firms arms, abdomen or legs." }, p: 75, min: 45, tags: ["sinbaja", "bono"], sesion: 14 },
    { id: "presoterapia", n: { es: "Presoterapia", en: "Pressotherapy" }, d: { es: "Drenaje para piernas cansadas y retención de líquidos.", en: "Drainage for tired legs and fluid retention." }, p: 40, min: 45, tags: ["sinbaja", "bono"], sesion: 7 },
    { id: "drenaje", n: { es: "Drenaje linfático manual", en: "Manual lymphatic drainage" }, d: { es: "Técnica manual suave que desinflama y alivia.", en: "Gentle manual technique that reduces swelling and relieves." }, p: 60, min: 60, tags: ["sinbaja"] },
    { id: "maderoterapia", n: { es: "Maderoterapia", en: "Wood therapy" }, d: { es: "Masaje modelador con utensilios de madera.", en: "Contouring massage with wooden tools." }, p: 55, min: 60, tags: ["sinbaja", "bono"], img: "1519823551278-64ac92734fb1", sesion: 7 }
  ]},
  { id: "capilar", icon: "hair", title: { es: "Medicina capilar", en: "Hair medicine" }, img: "1522337360788-8b13dee7a37e",
    intro: { es: "Frena la caída y mejora la densidad con tratamientos médicos. Empezamos con un diagnóstico.", en: "Stop hair loss and improve density with medical treatments. We start with a diagnosis." }, items: [
    { id: "diagnostico-capilar", n: { es: "Diagnóstico capilar con tricoscopia", en: "Hair diagnosis with trichoscopy" }, d: { es: "Vemos el cuero cabelludo con aumento y te explicamos la causa de la caída.", en: "We examine the scalp under magnification and explain the cause of hair loss." }, p: 0, min: 30, tags: ["medico", "rapido"] },
    { id: "prp-capilar", n: { es: "Plasma rico en plaquetas (PRP) capilar", en: "Hair PRP (platelet-rich plasma)" }, d: { es: "Con tu propio plasma, para fortalecer el folículo.", en: "With your own plasma, to strengthen the follicle." }, p: 220, min: 60, tags: ["medico", "bono"], img: "1522337360788-8b13dee7a37e", star: true, sesion: 30 },
    { id: "mesoterapia-capilar", n: { es: "Mesoterapia capilar", en: "Hair mesotherapy" }, d: { es: "Vitaminas y activos directamente en el cuero cabelludo.", en: "Vitamins and actives straight into the scalp." }, p: 120, min: 30, tags: ["medico", "bono", "rapido"], sesion: 21 }
  ]}
];
