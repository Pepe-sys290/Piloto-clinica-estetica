# Nácar Clínica Estética · Web, citas online con IA y panel para clínicas de medicina estética

**Demo en vivo:** [web](https://pepe-sys290.github.io/Piloto-clinica-estetica/) · [panel de la clínica](https://pepe-sys290.github.io/Piloto-clinica-estetica/panel.html) (PIN `1234`)

Producto llave en mano para clínicas de medicina estética: una web propia de aspecto premium que **reserva citas de verdad** (formulario y asistente con IA, también por WhatsApp y teléfono) y un **panel para recepción** que gestiona la agenda, los recordatorios y los seguimientos. Es la cuarta versión del piloto, tras el restaurante (*Sal y Brasa*), la peluquería (*Raíz*) y el taller (*Vulcano*), adaptada a una clínica ficticia del barrio de Salamanca (Madrid). Todos los datos son de ejemplo.

## Por qué le interesa a una clínica

| Problema de la clínica | Qué hace Nácar |
|---|---|
| El teléfono suena mientras recepción atiende y la doctora está en cabina | El paciente reserva solo, 24 h, en la web, por WhatsApp o por teléfono con un agente de voz |
| Doctoralia y Treatwell cobran comisión y muestran a la competencia al lado | Reserva en **su propia web**, con su marca, sin comisión por cita |
| Ausencias («no vino») | **Recordatorios de mañana** listos para enviar por WhatsApp con un clic, con control de quién está avisado |
| Revisiones y sesiones que nadie recuerda | Lista de **seguimientos**: a quién le toca la revisión o la siguiente sesión esta semana y aún no tiene cita, con el mensaje ya escrito y botón «+ Cita» |
| Tratamientos médicos que no se deben reservar a ciegas | Hilos, rinomodelación, bioestimuladores… entran como **solicitud de valoración** que la clínica confirma |
| Miedo del paciente nuevo | Valoración gratuita, «Tu primera visita» en 4 pasos, precios publicados y presupuesto cerrado |
| Normativa sanitaria y de datos | La web **no pide datos de salud**, el asistente no diagnostica ni promete resultados, registro sanitario visible, +18 en el consentimiento y textos legales adaptados |

## Qué incluye

1. **La web de la clínica** (`web/`), de estética premium: marfil y nácar iridiscente, tinta azul pizarra y champán; Bodoni Moda + Jost; fotos en arco.
   - Portada con próxima valoración libre en tiempo real, bloque **«¿Qué te gustaría mejorar?»** con los 6 tratamientos más pedidos, compromisos, tratamientos por categoría con precios, primera visita en 4 pasos, cita online, la clínica, equipo médico, sellos, galería, opiniones, preguntas frecuentes y contacto.
   - Página de **tratamientos y precios** por categorías (valoración, facial, medicina estética, láser, corporal, capilar), con filtros (lo realiza un médico, sin tiempo de recuperación, bonos de sesiones, express, precio cerrado), buscador, «Reservar» en cada tratamiento y lista de precios en PDF.
   - Español e inglés, móvil primero, SEO local (`MedicalClinic` y `FAQPage`).
2. **Dos formas de pedir cita** (sección *Pide cita*, en pestañas):
   - **Formulario por pasos, sin IA:** tratamiento(s) con suma de precio y duración → día y hora con **huecos libres reales** y profesional opcional → datos del paciente (nombre, teléfono, email, si es su primera visita) → confirmación con resguardo, «Añadir al calendario» (.ics) y WhatsApp.
   - **Asistente con IA:** entiende lo que el paciente quiere mejorar («arrugas de la frente», «manchas», «grasa en el abdomen»), propone el tratamiento y el hueco, y da, cambia o cancela citas. Usa Claude (`claude-haiku-5-5` por defecto) o Gemini. No diagnostica, no pide datos de salud y ante una reacción adversa deriva a la clínica o al 112.
3. **El mismo asistente por WhatsApp y por teléfono** (WhatsApp Cloud API de Meta y ElevenLabs).
4. **El panel de la clínica** (`/panel`, PIN 1234):
   - Indicadores del día: pacientes, facturación prevista, ocupación de agenda, % de citas online, primeras visitas y valoraciones pendientes.
   - **Recordatorios** (citas del próximo día de apertura) y **Seguimientos** (revisiones y siguientes sesiones que tocan esta semana), con WhatsApp en un clic.
   - **Agenda por profesional** con cada cita ocupando su duración, origen por colores y marca de primera visita.
   - **Pacientes del día:** *💬 Recordar → Ha llegado → Finalizar → 💬 ¿Qué tal?* (mensaje de cuidados posteriores), avisos en rojo si el paciente menciona alergias, embarazo, anticoagulantes…
   - Solicitudes de valoración por confirmar, citas a mano con aviso de choques y sugerencia de profesional libre, equipo (especialidades y días libres) y reglas de las citas.
   - Se actualiza solo y avisa cuando entra una cita online.

## Probar la demo

**Sin instalar nada:** abre la [demo en vivo](https://pepe-sys290.github.io/Piloto-clinica-estetica/). Funciona en **modo demo**: la misma lógica del servidor corre en tu navegador (`web/js/demo-api.js`), así que el formulario reserva con huecos reales y la cita aparece en el [panel](https://pepe-sys290.github.io/Piloto-clinica-estetica/panel.html) de ese mismo navegador. El asistente de la demo informa de tratamientos, precios y huecos; el que reserva con IA necesita el servidor.

**Con el servidor (todo, incluida la IA)** — hace falta Node 20 o superior:

```powershell
cd server
```
```powershell
npm install
```
```powershell
npm start
```

- Web: http://localhost:5173 · Tratamientos y precios: http://localhost:5173/servicios.html
- Panel: http://localhost:5173/panel (PIN 1234)

**El formulario y el panel funcionan sin clave de IA.** Para el asistente, copia `server/.env.example` como `server/.env` y pon **una** clave:
- **Claude (producción):** `ANTHROPIC_API_KEY` (console.anthropic.com).
- **Gemini gratis (solo pruebas con datos inventados):** `GEMINI_API_KEY` (aistudio.google.com/apikey).

### Guion para presentarlo a una clínica (5 minutos)
1. **Web en el móvil:** portada, «¿Qué te gustaría mejorar?» y precios. Cambia a inglés.
2. **Pide una cita** con el formulario («Arrugas de expresión» → un día → una hora → datos): abre el panel al lado y aparece al momento, con aviso.
3. **Asistente:** escribe «quiero quitarme las ojeras, ¿cuánto cuesta?».
4. **Panel:** recordatorios de mañana (pulsa «💬 Recordar»), seguimientos («+ Cita» a quien le toca la revisión), y en la lista del día «Ha llegado» → «Finalizar».
5. Cierra con la cuenta: una ausencia evitada o una revisión recuperada al día paga el servicio.

Antes de cada reunión, en *Ajustes → Restablecer datos de demo* vuelves a la agenda de ejemplo (dos semanas de citas, seguimientos y dos valoraciones pendientes). En la demo de GitHub Pages los datos se regeneran solos cada día.

Variables opcionales en `.env`: `AGENT_PROVIDER` (`anthropic`/`gemini`), `AGENT_MODEL`, `AGENT_EFFORT`, `PANEL_PIN`, `PORT`, y los límites `FORM_LIMIT_PER_IP`, `FORM_LIMIT_PER_DAY`, `CHAT_LIMIT_PER_IP`, `CHAT_LIMIT_PER_DAY`.

## Adaptarlo a una clínica real (todo en `web/js/data.js`)
| Qué | Dónde |
|---|---|
| Nombre, teléfono, **WhatsApp**, email, dirección, redes, año de apertura, **nº de registro sanitario** | objeto `SITE` |
| Horario (también partido) | `SITE.hours` (`dias`: 0 = domingo … 6 = sábado; `slots`: una o dos franjas) |
| Compromisos de la portada y sellos de la franja | `SITE.perks`, `SITE.highlights` |
| Preguntas frecuentes y políticas (las usa también el asistente) | `SITE.policies` |
| **Tratamientos**: precio, «desde», duración, etiquetas, foto, si requiere valoración (`consulta`), días hasta la revisión (`revision`) o la siguiente sesión (`sesion`) | `SERVICES` |
| Etiquetas (médico, sin baja, bono, rápido, valoración) | `TAGS` |
| **Equipo**: nombre, puesto, foto, especialidades y días libres (sin especialidades = no recibe citas, p. ej. coordinación) | `TEAM` (equipo inicial; luego se gestiona en el panel) |
| Galería y fotos principales | `GALLERY`, `HERO_IMG`, `STUDIO_IMG` (ahora Unsplash; usa fotos propias, p. ej. `img/cabina.webp`) |
| Reseñas | `REVIEWS` (pon reseñas reales) |

- Los `id` de tratamientos y profesionales los usan las citas guardadas: no los cambies si ya hay citas.
- Textos fijos en `web/index.html` y `web/servicios.html` (la versión inglesa va en `data-en`).
- Datos repetidos a mano en los HTML (teléfono en `tel:`, dirección, títulos SEO, canonical): búscalos al poner los reales (`nacarclinica.example`, `910 00 00 00`, `Jorge Juan`).
- Si cambias `server/store.mjs` o las rutas de `server/server.mjs`, regenera la demo del navegador: `node tools/build-demo.mjs`.

## Cómo funcionan las citas
- **Duración:** suma de los tratamientos (higiene facial 60 min + presoterapia 45 min = 1 h 45). Ajustable en el panel.
- **Asignación de profesional:** el elegido si hace esos tratamientos, trabaja ese día y está libre; si no, el que esté libre y tenga menos carga. Un tratamiento de varias categorías lo hace un único profesional que las tenga todas (los inyectables y la valoración, solo médicos).
- **Reglas** (panel → Ajustes): horas cada 30 min, margen entre pacientes, 2 h de antelación mínima y 2 h de duración máxima que se confirma sola.
- **Valoraciones:** los tratamientos marcados `consulta` y las combinaciones de más de 2 h entran como *pendiente* y salen en el panel en «solicitudes de valoración por confirmar».
- **Recordatorios:** citas confirmadas del próximo día que abre la clínica; al pulsar «💬 Recordar» se abre WhatsApp con el mensaje y la cita queda marcada como avisada.
- **Seguimientos:** pacientes con un tratamiento realizado cuya revisión o siguiente sesión vence en ±7 días y que no tienen cita futura. Al escribirles queda marcado «mensaje enviado»; «✓» lo quita de la lista.
- **Cambiar o cancelar:** con el asistente, por nombre **o teléfono**.

Herramientas del asistente: `consultar_disponibilidad`, `crear_cita`, `buscar_cita`, `modificar_cita`, `cancelar_cita`, `solicitud_valoracion`.

API pública del formulario: `GET /api/dias?servicios=a,b&profesional=auto`, `GET /api/disponibilidad?servicios=…&fecha=YYYY-MM-DD&profesional=auto` y `POST /api/citas` (con campo trampa para robots y límites por IP).

## WhatsApp
El mismo asistente atiende por WhatsApp con la API oficial de Meta (WhatsApp Cloud API). Las citas aparecen en el panel con la etiqueta 💬 WhatsApp.

1. En developers.facebook.com: *Crear app* (tipo Empresa) → producto **WhatsApp** → *Configuración de la API*. Copia:
   - el **token temporal** → `WHATSAPP_TOKEN`
   - el **identificador del número** → `WHATSAPP_PHONE_NUMBER_ID`
   - en *Configuración → Básica*, la **clave secreta de la app** → `WHATSAPP_APP_SECRET`

   Inventa un texto largo para `WHATSAPP_VERIFY_TOKEN`. Añade tu móvil en *Para* para poder probar.
2. Haz pública la dirección del servidor: publícalo en Render ([docs/despliegue.md](docs/despliegue.md)) o, en local, con `cloudflared tunnel --url http://localhost:5173`.
3. En *WhatsApp → Configuración*: URL de devolución de llamada `https://…/webhook/whatsapp`, el mismo token de verificación y suscripción al campo **messages**.
4. Reinicia el servidor: en consola debe salir `WhatsApp: activo`.

Para producción: número propio de la clínica verificado en Business Manager, token permanente y `SITE.whatsapp` en `data.js`. Las respuestas dentro de las 24 h desde que escribe el paciente no se cobran; los mensajes que inicia la clínica de forma automática (recordatorios masivos) usan plantillas con coste. Los recordatorios y seguimientos del panel se envían desde el WhatsApp de recepción, sin coste.

## Teléfono
Guía en [docs/elevenlabs.md](docs/elevenlabs.md): desvía al agente las llamadas que no se contestan en 15 segundos y las de fuera de horario.

## Publicar
Guía en [docs/despliegue.md](docs/despliegue.md): GitHub Pages para la demo (modo demo en el navegador) y Render para el servidor real (`render.yaml` ya preparado).

## Cómo está hecho
| Archivo | Qué hace |
|---|---|
| `server/server.mjs` | Servidor HTTP: sirve `web/`, API del formulario (`/api/dias`, `/api/disponibilidad`, `/api/citas`), del asistente (`/api/chat`), del próximo hueco (`/api/huecos`) y del panel (`/api/panel/*`, con PIN: estado, recordatorios, seguimientos, citas, equipo, ajustes). Límites de uso y `/healthz` |
| `server/store.mjs` | Datos (JSON en `server/data/db.json`), horario, duraciones, disponibilidad, asignación de profesional, seguimientos y datos de demo |
| `server/agent.mjs` | Asistente: prompt (sale de `data.js`), herramientas y bucle con Claude o Gemini |
| `server/whatsapp.mjs` · `server/voz.mjs` | Canales de WhatsApp y de teléfono (ElevenLabs) |
| `tools/build-demo.mjs` → `web/js/demo-api.js` | Copia de la lógica del servidor para el navegador (modo demo en GitHub Pages) |
| `web/index.html` · `js/app.js` | Portada |
| `web/js/cita.js` | Formulario de cita por pasos y pestañas Formulario / Asistente |
| `web/js/chat.js` | Asistente en la web |
| `web/servicios.html` · `js/servicios.js` | Tratamientos y precios, filtros y PDF |
| `web/panel.html` · `js/panel.js` · `css/panel.css` | Panel de la clínica |
| `web/js/common.js` · `js/icons.js` · `css/styles.css` | Idioma, cabecera, pie, iconos y estilos |

**Limitaciones de esta versión:** el PIN del panel no es un sistema de usuarios; las conversaciones del asistente viven en memoria; la base de datos es un JSON (para demo); los recordatorios y seguimientos se envían con un clic desde el panel, no automáticamente; no sustituye a la historia clínica (se complementa con el software clínico de la clínica).

## Pendiente antes de publicar para una clínica real
- [ ] Fotos reales de la clínica, del equipo y de las cabinas, y logo (nunca fotos de resultados sin consentimiento escrito).
- [ ] Datos reales (teléfono, WhatsApp, dirección, horario, coordenadas `geo`, nº de registro sanitario y de colegiado).
- [ ] Tratamientos, precios y duraciones reales; especialidades y días libres del equipo.
- [ ] Completar y revisar con un profesional las páginas legales (protección de datos sanitarios y publicidad sanitaria).
- [ ] Reseñas reales y enlace a la ficha de Google.
- [ ] `PANEL_PIN` propio y base de datos persistente en el servidor.
- [ ] Pasar Lighthouse tras sustituir las imágenes.

## Estructura
```
proyecto-clinica-estetica/
├── README.md
├── render.yaml                ← publicación del servidor en Render
├── docs/
│   ├── analisis-competencia.md
│   ├── despliegue.md
│   └── elevenlabs.md
├── tools/build-demo.mjs       ← genera web/js/demo-api.js
├── server/                    ← formulario, asistente, panel y datos
│   ├── server.mjs · store.mjs · agent.mjs · whatsapp.mjs · voz.mjs
│   ├── .env.example           ← cópialo como .env (no va a git)
│   └── data/db.json           ← se crea solo (no va a git)
├── web/
│   ├── index.html, servicios.html, panel.html, aviso-legal.html, privacidad.html, cookies.html
│   ├── css/styles.css · css/panel.css
│   ├── js/data.js (datos editables) · common.js · icons.js · app.js · cita.js · chat.js · servicios.js · panel.js · demo-api.js
│   └── robots.txt, sitemap.xml
└── .claude/                   ← configuración de arranque local
```
