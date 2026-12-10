# Análisis de competencia y decisiones de diseño (clínica de medicina estética)

> **Alcance y límites.** Búsqueda web de diciembre de 2026. Casi todas las fuentes sobre software son **comparativas escritas por los propios proveedores** (Pabau, AgendaPro, Zenoti), y las cifras sobre ausencias vienen de casos publicados por empresas de mensajería, sin grupo de control. Los datos de clínicas salen de directorios (Doctoralia, Treatwell, Booksy) y pueden estar desactualizados. **Antes de una venta conviene revisar a mano la web de la clínica concreta** (lista al final) y comprobar los precios actuales de los competidores.

## 1. Cómo captan pacientes hoy las clínicas estéticas (Madrid)

| Canal / ejemplo (según las fuentes) | Qué se ve | Qué nos enseña |
|---|---|---|
| **Doctoralia** (fichas de clínicas del barrio de Salamanca y otras) | Reserva online con calendario en tiempo real y recordatorio antes de la visita; muchas clínicas publican la **primera visita o la revisión como gratuita** | El paciente ya espera **ver huecos reales y reservar sin llamar**. La valoración gratuita es la puerta de entrada estándar |
| **Treatwell / Booksy** | Fichas con precios visibles, reserva online y miles de opiniones en las clínicas más activas | **Precio a la vista + reseñas** = confianza. Pero la clínica paga comisión y el paciente es «del marketplace», no suyo |
| **Webs propias** de clínicas | Muy desiguales: muchas solo con formulario de contacto genérico o teléfono, y sin precios | Hueco claro para una web propia que **reserve de verdad** y publique precios |

**Patrón principal:** la reserva online existe, pero **en plataformas de terceros**, con su marca, sus comisiones y su competencia en la misma pantalla (la clínica de al lado aparece en el mismo listado). En la web propia, la mayoría sigue dependiendo del teléfono y del formulario de «te llamamos».

## 2. Software de gestión del sector (lo que ya pueden tener las clínicas)

| Producto (según las fuentes) | Enfoque | Cómo encajamos |
|---|---|---|
| **Clinic Cloud** | Gestión de clínicas privadas en la nube, historia clínica multiespecialidad, facturación (TicketBai/Verifactu), integración con Doctoralia | No competimos con la historia clínica: **somos la capa de captación y agenda online** de la web propia |
| **Flowww** | Software para clínicas de medicina estética en España/Europa; una comparativa de AgendaPro cita planes de ~59 a ~249 €/mes (verificar) | Igual: complemento, no sustituto. A futuro, integración por API |
| **Pabau, Zenoti, AgendaPro** | Suites completas (agenda, CRM, consentimientos, marketing), en su mayoría de origen extranjero | Potentes pero caras y complejas; nuestra propuesta es **llave en mano, en español, con su marca y en días** |
| **Doctoralia / Treatwell** | Marketplaces de captación | Nuestra web **recupera al paciente para la clínica**: sin comisión por cita y sin competencia en pantalla |

## 3. El dolor que vendemos: ausencias y pacientes que no vuelven

- Fuentes del sector (NextMotion, Boulevard) sitúan las **ausencias en clínicas estéticas en torno al 15-25 %**, frente al 5-10 % de la consulta médica general. Son cifras de proveedores: úsalas como orden de magnitud, no como dato.
- Casos publicados por un proveedor de WhatsApp (QuickReply.ai) describen bajadas de ausencias de 27 % → 17 % y de 23 % → 11 % al mover los recordatorios a WhatsApp. **No son estudios independientes**: lo prudente es proponer a la clínica medir un mes antes y un mes después.
- Los tratamientos estéticos **viven de la recurrencia** (revisión a los 15 días, sesiones de láser cada 6-8 semanas, mantenimiento de inyectables). Cada revisión o sesión que nadie recuerda es facturación perdida.

## 4. Oportunidades de diferenciación de Nácar (lo que enseña la demo)

1. **Reserva online en la web propia, sin comisiones y con disponibilidad real** por profesional y especialidad (los inyectables solo con médico; la depilación con quien tiene láser), por dos caminos: **formulario por pasos** y **asistente con IA** que entiende «quiero quitarme las arrugas de la frente» y busca tratamiento y hueco. El mismo asistente atiende **WhatsApp y el teléfono** (ElevenLabs).
2. **Valoración médica gratuita como puerta de entrada**, y los tratamientos que lo requieren (hilos, rinomodelación, bioestimuladores…) entran como **solicitud pendiente**: nadie reserva a ciegas un tratamiento médico.
3. **Panel pensado para recepción:** agenda por profesional, pacientes del día con «Ha llegado / Finalizar», **recordatorios de mañana con un clic por WhatsApp** y **seguimientos**: la lista de pacientes a los que les toca la revisión o la siguiente sesión esta semana y aún no tienen cita, con el mensaje ya escrito.
4. **Cumplimiento sanitario desde el diseño:** la web no pide ni guarda datos de salud, el asistente no diagnostica ni promete resultados, el registro sanitario está a la vista, el consentimiento incluye la mayoría de edad y los textos legales están adaptados (plantillas que debe revisar un jurista).
5. **Precios publicados con «desde» explicado** y presupuesto cerrado en la valoración.
6. **Próxima valoración libre en portada**, que demuestra disponibilidad real.

## 5. Decisiones de diseño derivadas

- Estética de **lujo sereno**: marfil y nácar con brillo iridiscente (rosa, lavanda, aguamarina), tinta azul pizarra y champán; titulares en Bodoni Moda y texto en Jost; arcos en las fotos. Transmite clínica premium y se aleja de las plantillas médicas frías.
- Bloque «**¿Qué te gustaría mejorar?**» con los 6 tratamientos más pedidos y su precio, justo bajo la portada.
- Sección «**Tu primera visita**» en 4 pasos: reduce el miedo de quien nunca ha ido a una clínica estética.
- Pestañas **Formulario / Asistente** en la sección de cita; el formulario funciona sin IA (más barato y fiable).
- Datos estructurados `MedicalClinic` con catálogo y `FAQPage`.
- **Demo sin servidor** (GitHub Pages) con la misma lógica que el producto: se puede enseñar a una clínica con un enlace, en el móvil, en la propia visita comercial.

## 6. Revisión manual antes de visitar una clínica

Abrir y anotar: si reserva en su web o deriva a Doctoralia/Treatwell, si publica precios, si la valoración es gratuita, cuántas reseñas tiene, qué software de gestión usa (a veces aparece en el pie o en el enlace de reserva) y su velocidad en móvil. Con eso se personaliza la demo (nombre, colores, tratamientos y precios en `web/js/data.js`) en una tarde.

## Fuentes consultadas

- Directorios: [Doctoralia · médicos estéticos en Madrid](https://www.doctoralia.es/medico-estetico/madrid), [Doctoralia · consulta de valoración en Madrid](https://www.doctoralia.es/tratamientos-servicios/consulta-de-valoracion-2/madrid), [Doctoralia · revisión de medicina estética](https://www.doctoralia.es/tratamientos-servicios/revision-medicina-estetica/madrid), [Treatwell · clínicas en Madrid](https://www.treatwell.es/establecimientos/tipo-clinica/en-madrid-es/), [Treatwell · barrio de Salamanca](https://www.treatwell.es/establecimientos/tipo-clinica/en-barrio-de-salamanca-madrid-es/pagina-2/), [Booksy · Madrid](https://booksy.com/es-es/s/consulta-medica/53009_madrid).
- Software: [Pabau · alternativas a Clinic Cloud](https://pabau.com/es/blog/alternativas-a-clinic-cloud/), [Pabau · software de medicina estética](https://pabau.com/es/blog/software-medicina-estetica/), [AgendaPro · software para clínicas estéticas 2026](https://agendapro.com/blog/software-para-clinica-estetica/), [Zenoti · software para medicina estética](https://www.zenoti.com/es/medical-spa-software), [Capterra · medical spa](https://www.capterra.es/directory/30582/medical-spa/software).
- Ausencias y recordatorios: [NextMotion](https://www.nextmotion.net/blog/reduce-no-shows-aesthetic-clinic-scheduling), [Boulevard](https://www.joinblvd.com/blog/patient-appointment-reminders), [QuickReply.ai · V6Clinics](https://www.quickreply.ai/case-study/v6-clinics-customer-communication), [QuickReply.ai · AAYNA Clinic](https://www.quickreply.ai/case-study/aayna-clinic-customer-communication), [Twilio · recordatorios por WhatsApp](https://twilio.com/en-us/blog/reduce-no-shows-whatsapp-reminders).
