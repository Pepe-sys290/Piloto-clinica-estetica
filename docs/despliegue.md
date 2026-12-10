# Publicar la clínica (web + formulario + asistente + panel)

Hay dos formas de enseñar o usar el producto:

| | GitHub Pages (demo) | Render (servidor real) |
|---|---|---|
| Web, tratamientos y precios | ✅ | ✅ |
| Formulario de cita con huecos reales | ✅ en modo demo | ✅ |
| Panel de la clínica | ✅ en modo demo (PIN 1234) | ✅ con tu `PANEL_PIN` |
| Asistente de citas con IA (web, WhatsApp, teléfono) | Asistente guiado (precios y huecos, sin IA) | ✅ con clave de IA |
| Datos | En el navegador de cada visitante, se regeneran cada día | En el servidor, compartidos entre web y panel |

**Modo demo (GitHub Pages):** como Pages no ejecuta servidor, `web/js/demo-api.js` atiende las llamadas `/api/*` dentro del navegador con **la misma lógica que el servidor** (horarios, duración de tratamientos, especialidades, asignación de profesional, recordatorios, seguimientos). Lo que reserva un visitante aparece en el panel **de ese mismo navegador**. Es perfecto para enseñar el producto a una clínica con un enlace, sin instalar nada. Se activa solo en `*.github.io` o añadiendo `?demo=1` a la dirección.

> Si cambias `server/store.mjs` o las rutas de `server/server.mjs`, regenera la demo: `node tools/build-demo.mjs`.

## Publicar la demo en GitHub Pages
```powershell
git subtree split --prefix web -b gh-pages
git push -f origin gh-pages
```
En GitHub: **Settings → Pages → Branch: `gh-pages` / root**. La web queda en `https://USUARIO.github.io/REPOSITORIO/` y el panel en `…/panel.html`.

## Publicar el servidor real en Render
> Lo que necesitas: una cuenta en [render.com](https://render.com) (puedes entrar con GitHub) y el repositorio. La configuración ya está en `render.yaml`.
> **El formulario de cita y el panel funcionan sin clave de IA.** La clave solo hace falta para el asistente (chat, WhatsApp y teléfono).

### 1. (Opcional) Clave de IA para el asistente
Elige **una** (se pega solo en Render, nunca en el repositorio):
- **Claude (producción):** `ANTHROPIC_API_KEY` en [console.anthropic.com](https://console.anthropic.com) → *API Keys*. Prepago: con unos 5 € hay para cientos de citas con el modelo por defecto (Claude Haiku 5.5).
- **Gemini gratis (solo demo con datos inventados):** `GEMINI_API_KEY` en [aistudio.google.com/apikey](https://aistudio.google.com/apikey) y la variable `AGENT_PROVIDER` = `gemini`.

### 2. Crear el servicio
1. En Render: **New +** → **Blueprint** → elige el repositorio (rama `main`).
2. Render detecta `render.yaml` y pide los valores secretos:
   - `PANEL_PIN`: el PIN del panel. **Elige uno tuyo** (no el `1234` de la demo): el enlace es público.
   - `ANTHROPIC_API_KEY`: la clave del paso 1, o un texto cualquiera (`sin-clave`) si aún no la tienes.
3. **Apply**. La primera publicación tarda 2-3 minutos.

### 3. Direcciones
Con la dirección que da Render (por ejemplo `https://nacar-clinica.onrender.com`):
- **Web, formulario y asistente:** la raíz
- **Tratamientos y precios:** `…/servicios.html`
- **Panel de la clínica:** `…/panel` (PIN: el de `PANEL_PIN`)
- **Comprobación:** `…/healthz` responde `ok`

### 4. A tener en cuenta
- **Plan gratuito:** se duerme tras 15 minutos sin visitas; la primera carga tarda ~1 minuto. El plan *Starter* (~7 €/mes) lo mantiene despierto.
- **Base de datos temporal:** en el plan gratuito las citas viven en un archivo del servidor y se pierden al reiniciarse (vuelve la agenda de ejemplo). Para la demo es lo deseable; para una clínica real hace falta un disco persistente o una base de datos.
- **Datos de salud:** el sistema de citas **no pide ni guarda datos de salud** (el asistente tiene instrucciones de no pedirlos). La historia clínica sigue en el software clínico del centro.
- **Protección contra abusos:**
  - Formulario: máximo 6 citas por persona cada hora y 200 al día (`FORM_LIMIT_PER_IP`, `FORM_LIMIT_PER_DAY`), campo trampa para robots y comprobación del hueco en el servidor.
  - Asistente: 40 mensajes por persona cada 10 minutos y 1.000 al día (`CHAT_LIMIT_PER_IP`, `CHAT_LIMIT_PER_DAY`).
  - Panel: se bloquea 15 minutos tras 8 PIN incorrectos.
- **Actualizaciones:** cada cambio en `main` se publica solo.
- **WhatsApp y teléfono:** webhook de Meta: `https://TU-SERVICIO.onrender.com/webhook/whatsapp`. Herramientas de ElevenLabs: `https://TU-SERVICIO.onrender.com/api/voz/…`. Sus claves (`WHATSAPP_*`, `VOICE_TOOLS_KEY`) van en *Environment*.

## Otras opciones
Es un servidor Node 20+ con una sola dependencia: `cd server && npm ci && node server.mjs` con las mismas variables. Sirve en Railway, Fly.io o un VPS. Detrás de un proxy lee la IP real de `X-Forwarded-For` para los límites.
