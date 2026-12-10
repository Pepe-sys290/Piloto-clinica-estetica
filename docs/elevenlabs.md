# Agente telefónico con ElevenLabs (demo)

ElevenLabs pone la voz, entiende al paciente y decide qué decir. Para consultar y gestionar citas llama a las **herramientas** de nuestro servidor (`/api/voz/*`), que usan el mismo sistema que la web, el formulario, WhatsApp y el panel. Las citas hechas por teléfono aparecen en el panel con la etiqueta **📞 Teléfono**.

En una clínica estética es donde más se nota: recepción está con un paciente, la doctora en cabina y el teléfono suena. Lo habitual es desviar al agente las llamadas que no se contestan en 15 segundos y todas las de fuera de horario.

## Antes de empezar
1. El servidor tiene que estar en marcha y accesible desde internet: o publicado en Render (`docs/despliegue.md`), o en local con el túnel:
   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```
   Apunta la dirección pública (la llamaremos **BASE**). Con el túnel cambia cada vez que se reinicia: entonces hay que actualizar la URL de cada herramienta en ElevenLabs.
2. En `server/.env` (o en *Environment* de Render) define `VOICE_TOOLS_KEY`: es la clave que ElevenLabs enviará en la cabecera `X-Agent-Key`.
3. El texto del agente está siempre actualizado (con tratamientos, precios, equipo y políticas de `web/js/data.js`) en: **BASE/api/voz/prompt**. Ábrelo en el navegador y cópialo entero.

## 1. Crear el agente
1. Crea una cuenta en **elevenlabs.io** (el plan gratuito permite probar).
2. **Agents** → **Create agent** → plantilla en blanco (*Blank*).
3. Nombre: `Nácar Clínica Estética · Citas`.
4. En la pestaña **Agent**:
   - **Agent language:** Spanish (Español).
   - **First message:** `Nácar Clínica Estética, buenos días. Soy el asistente de citas. ¿En qué tratamiento estás pensando o qué te gustaría mejorar?`
   - **System prompt:** pega el texto de BASE/api/voz/prompt.
   - **LLM:** uno rápido (p. ej. un modelo *Flash/Haiku/mini*).
5. **Voice:** una voz cálida en **español de España**.
6. **Herramientas de sistema:** activa **End call** y, si quieres, **Transfer to number** hacia recepción para dudas médicas.

## 2. Añadir las herramientas
**Tools** → **Add tool** → **Webhook**, una por fila. En todas:
- **Method:** `POST`
- **URL:** `BASE/api/voz/<nombre>` (por ejemplo `https://xxx.onrender.com/api/voz/crear_cita`)
- **Headers:** `X-Agent-Key` = el valor de `VOICE_TOOLS_KEY` (mejor como *secret*)
- **Body parameters:** los de la tabla; sus valores los rellena el agente (*LLM prompt*).

`servicios` es una lista de ids de tratamiento (los que aparecen entre corchetes en el prompt, p. ej. `valoracion-medica`, `arrugas`, `labios`, `laser-piernas`). Si ElevenLabs no permite listas, decláralo como *string* con la descripción "ids separados por comas": el servidor acepta las dos formas.

| Herramienta (name) | Descripción | Parámetros del cuerpo |
|---|---|---|
| `fecha_actual` | Fecha y hora actuales en Madrid y calendario de los próximos días. Úsala antes de gestionar cualquier cita. | (ninguno) |
| `consultar_disponibilidad` | Comprueba si hay hueco. Sin hora, devuelve las horas libres del día y, si no hay, los próximos días con hueco. | `fecha` string oblig. "YYYY-MM-DD" · `servicios` lista oblig. · `hora` string opc. "HH:MM" · `profesional` string opc. "nombre o vacío" |
| `crear_cita` | Crea una cita confirmada, tras comprobar disponibilidad y con el sí del paciente. | `fecha` · `hora` · `servicios` · `nombre` "nombre y apellido" · `telefono` (oblig.) · `primera_visita` boolean opc. · `email` opc. · `profesional` opc. · `observaciones` opc. "sin datos de salud" |
| `buscar_cita` | Busca las citas futuras activas por nombre o teléfono. | `nombre_o_telefono` string oblig. · `fecha` string opc. |
| `modificar_cita` | Cambia una cita localizada por nombre o teléfono. Solo enviar lo que cambia. | `nombre_o_telefono` oblig. · `fecha_actual` · `hora_actual` · `fecha` · `hora` · `servicios` "lista completa nueva" · `profesional` · `observaciones` (opcionales) |
| `cancelar_cita` | Cancela una cita localizada por nombre o teléfono. | `nombre_o_telefono` oblig. · `fecha` opc. · `hora` opc. |
| `solicitud_valoracion` | Registra una solicitud pendiente (hilos, rinomodelación, bioestimuladores, perfilado o combinaciones muy largas); la clínica llamará para fijar la valoración médica. | `fecha` · `hora` · `servicios` · `nombre` · `telefono` (oblig.) · `primera_visita` opc. · `email` opc. · `observaciones` opc. |

Las herramientas responden siempre con JSON. Si algo no es posible devuelven `{"error": "..."}` con el motivo y alternativas (`horasLibresEseDia`, `proximosDiasConHueco`).

## 3. Probar sin número de teléfono
En el agente, **Test AI agent**: hablas por el micrófono del navegador. Pide por ejemplo "quiero quitarme las arrugas de la frente, el jueves por la tarde con la doctora Salas" y comprueba que aparece en el panel (`/panel`) con la etiqueta 📞 Teléfono. En la consola del servidor verás cada herramienta (`voz: crear_cita → ok`).

## 4. Número de teléfono
- **Prueba:** ElevenLabs → **Phone numbers** → importar un número de **Twilio**.
- **Clínica real:** número español (+34) en Twilio o por SIP, y en la operadora de la clínica un **desvío si no contesta** (y fuera de horario) al número del agente.

## Límites que tiene el agente (a propósito)
No diagnostica, no recomienda dosis ni promete resultados, no pide datos de salud y, ante una posible reacción adversa, indica llamar a la clínica o al 112. Todo eso está en el prompt (`server/agent.mjs`) y se puede ajustar.
