# Plantillas de WhatsApp a crear en Meta

Idioma: `es`. Categoría sugerida: **Utility**. Las variables no admiten saltos de línea; el flujo las limpia. Los textos de los botones son fijos (el id que se envía con cada botón lo pone el flujo).

Botones del menú (respuesta rápida, en este orden): `Ver horarios`, `Mis reservas`, `Cancelar reserva`.

| Nombre | Variables | Texto | Botones |
| --- | --- | --- | --- |
| `solo_texto` | — | Hola 👋 Por ahora solo puedo atender mensajes de texto. Escríbeme lo que necesitas, por ejemplo: «horarios para mañana». | — |
| `menu_bienvenida` | — | ¡Hola! 👋 Soy el asistente de reservas. ¿Qué quieres hacer? | Menú |
| `no_entendido` | — | No pude entender tu mensaje 🤔. Puedo ayudarte con estas opciones: | Menú |
| `pedir_fecha` | — | 📅 ¿Para qué día quieres ver los horarios? Escríbelo, por ejemplo: mañana, el viernes o 25 de diciembre. | — |
| `sin_disponibilidad` | {{1}} día (ejemplo `sáb 26 dic`) | Hola 👋 Por ahora no tenemos horarios libres para el día {{1}}. Escríbenos otra fecha y con gusto la consultamos de nuevo. | — |
| `pedir_nombre` | — | Para crear tu primera reserva necesito tu nombre completo. Escríbelo, por favor. | — |
| `reserva_creada` | {{1}} cancha, {{2}} día, {{3}} horario, {{4}} total | Ver el texto en varias líneas más abajo | `Confirmar`, `Cancelar` |
| `pago_qr` | {{1}} cancha, {{2}} día, {{3}} horario, {{4}} monto, {{5}} llave Bre-B, {{6}} minutos | 💳 Para asegurar tu reserva en {{1}} el {{2}} de {{3}}, paga {{4}} escaneando el QR o con la llave Bre-B: {{5}}. Tienes {{6}} minutos; pasado ese tiempo el horario se libera. | Encabezado: **imagen** (el flujo sube el QR) |
| `reserva_confirmada` | {{1}} cancha, {{2}} día, {{3}} horario | ✅ Tu reserva en {{1}} el {{2}} de {{3}} quedó confirmada. ¡Te esperamos! | — |
| `mis_reservas` | {{1}} lista en una línea | 📋 Tus próximas reservas: {{1}}. | — |
| `sin_reservas` | — | No tienes reservas próximas. Escribe «horarios» para reservar. | — |
| `cancelacion_ok` | {{1}} cancha, {{2}} día, {{3}} horario | Tu reserva en {{1}} el {{2}} de {{3}} fue cancelada. | — |
| `cancelacion_tardia` | — | No se pudo cancelar: ya pasó el plazo mínimo de aviso. Comunícate directamente con el club. | — |
| `horario_no_disponible` | — | 😕 Ese horario ya no está disponible. Escribe «horarios» para ver las opciones actuales. | — |
| `pago_recibido` | {{1}} monto, {{2}} cancha, {{3}} día, {{4}} horario, {{5}} saldo | ✅ Recibimos tu pago de {{1}} por tu reserva en {{2}} el {{3}} de {{4}}. {{5}} ¡Gracias por reservar con nosotros! | — |
| `pago_en_revision` | — | ⚠️ Recibimos tu pago, pero el horario ya no estaba libre. El club lo revisará y te contactará pronto. | — |
| `pago_pendiente` | — | Aún no vemos tu pago. Cuando se acredite te avisaremos por aquí. | — |
| `recordatorio_confirmar` | {{1}} cancha, {{2}} día, {{3}} horario | ⏰ Recordatorio: tienes reserva en {{1}} el {{2}} de {{3}}. ¿Confirmas que asistirás? | `Confirmar`, `Cancelar` |
| `error_tecnico` | — | Ups, tuvimos un problema técnico 😕. Intenta de nuevo en unos minutos. | — |

## Reglas de Meta al crearlas
- El cuerpo no puede empezar ni terminar con una variable (por eso `pago_recibido` cierra con un texto fijo).
- Nada de variables pegadas, y deben ser `{{1}}`, `{{2}}`... en orden.
- No repitas una misma variable en el mismo mensaje, ni entre encabezado y cuerpo.
- Crea las plantillas **solo con cuerpo** (y los botones indicados); sin encabezado, salvo `pago_qr`, que lleva imagen.
- Cada variable pide un ejemplo al crearla.

Ejemplos de variables: día `vie 12 dic`, horario `6 PM a 7 PM`, monto `$ 70.000`.

## Textos con varias líneas (copiar tal cual)
El texto fijo de una plantilla sí admite saltos de línea; solo los valores de las variables no.

`reserva_creada` (ejemplos: `Cancha 1`, `sáb 12 dic`, `6 PM a 7 PM`, `$ 80.000`):
```
✅ ¡Tu reserva fue creada!

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}
💰 Total: {{4}}

Confírmala con el botón de abajo para dejarla lista.
```
