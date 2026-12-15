# Plantillas de WhatsApp a crear en Meta

Crear en WhatsApp Manager → Plantillas de mensajes. Para **todas**: idioma `Español` (código `es`), categoría **Utilidad**, **sin encabezado** (solo `pago_qr` lleva encabezado de imagen) y sin pie de página.

## Reglas de Meta (todas las plantillas de abajo ya las cumplen)
- El cuerpo **no empieza ni termina con una variable**: siempre hay texto fijo antes y después.
- Las variables son `{{1}}`, `{{2}}`... en orden y **no se repiten** en el mismo mensaje.
- El texto fijo admite saltos de línea; los **valores** de las variables no (el flujo ya los limpia).
- Cada variable pide un **ejemplo** al crearla (se indica en cada plantilla).
- El flujo envía los valores en el mismo orden de `{{1}}`, `{{2}}`... Si cambias el orden en Meta, avísame para ajustar el flujo.

Botones de **respuesta rápida** del menú (en este orden): `Ver horarios`, `Mis reservas`, `Cancelar reserva`, `Clases`.

**No son plantillas** (mensajes interactivos libres, válidos dentro de las 24 horas siguientes al último mensaje del cliente, no requieren aprobación): las tarjetas de instructores (imagen + botón `Ver horarios` y, si hay más de 5, `Ver más`), la lista de días, la lista de horas de la clase y los botones de tipo de clase (`Individual`, `Grupal`). Solo las plantillas de este documento se envían fuera de la ventana de 24 horas o inician conversación.

---

## Sin variables

### `solo_texto`
```
Hola 👋 Por ahora solo puedo atender mensajes de texto. Escríbeme lo que necesitas, por ejemplo: «horarios para mañana».
```

### `menu_bienvenida`
```
¡Hola! 👋 Soy el asistente de reservas. ¿Qué quieres hacer?
```
Botones: `Ver horarios`, `Mis reservas`, `Cancelar reserva`, `Clases`. (Ahora son **4** botones de respuesta rápida: si ya la tenías aprobada con 3, edítala o créala de nuevo.)

### `no_entendido`
```
No pude entender tu mensaje 🤔. Puedo ayudarte con estas opciones:
```
Botones: `Ver horarios`, `Mis reservas`, `Cancelar reserva`, `Clases`. (Igual que el menú: **4** botones.)

### `pedir_fecha`
```
📅 ¿Para qué día quieres ver los horarios? Escríbelo, por ejemplo: mañana, el viernes o 25 de diciembre.
```

### `pedir_nombre`
```
Para crear tu primera reserva necesito tu nombre completo. Escríbelo, por favor.
```

### `sin_reservas`
```
No tienes reservas próximas. Escribe «horarios» para reservar.
```

### `cancelacion_tardia`
```
No se pudo cancelar: ya pasó el plazo mínimo de aviso. Comunícate directamente con el club.
```

### `horario_no_disponible`
```
😕 Ese horario ya no está disponible. Escribe «horarios» para ver las opciones actuales.
```

### `pago_en_revision`
```
⚠️ Recibimos tu pago, pero el horario ya no estaba libre. El club lo revisará y te contactará pronto.
```

### `pago_pendiente`
```
Aún no vemos tu pago. Cuando se acredite te avisaremos por aquí.
```

### `error_tecnico`
```
Ups, tuvimos un problema técnico 😕. Intenta de nuevo en unos minutos.
```

### `sin_clases`
```
Por ahora no hay clases disponibles 🎾. Escríbenos más tarde o comunícate directamente con el club.
```

### `sin_horarios_clase`
```
😕 No hay horarios libres para ese día. Escribe «clases» para elegir otro día u otro instructor.
```

### `clase_no_disponible`
```
😕 Esa clase ya no está disponible. Escribe «clases» para ver las opciones actuales.
```

### `clase_ya_inscrito`
```
Ya estás inscrito en esa clase ✅. Escribe «mis reservas» para ver tus próximas reservas.
```

### `servicio_no_disponible`
```
Por ahora este club no está tomando reservas por WhatsApp 🙏. Intenta más tarde o comunícate directamente con el club.
```

---

## Con variables

### `sin_disponibilidad`
Ejemplo de `{{1}}`: `sáb 26 dic`
```
Hola 👋 Por ahora no tenemos horarios libres para el día {{1}}. Escríbenos otra fecha y con gusto la consultamos de nuevo.
```

### `reserva_creada`
Ejemplos: `{{1}}` `Cancha 1` · `{{2}}` `sáb 12 dic` · `{{3}}` `6 PM a 7 PM` · `{{4}}` `$ 80.000`
```
✅ ¡Tu reserva fue creada!

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}
💰 Total: {{4}}

Confírmala con el botón de abajo para dejarla lista.
```
Botones: `Confirmar`, `Cancelar`.

### `pago_qr`
Encabezado: **Imagen** (ejemplo: cualquier imagen). Sirve también para el anticipo de una clase: entonces `{{1}}` es `Clase con <instructor>`. Ejemplos: `{{1}}` `Cancha 1` · `{{2}}` `sáb 12 dic` · `{{3}}` `6 PM a 7 PM` · `{{4}}` `$ 40.000` · `{{5}}` `@FCWHUYLIV2MWUEUESTONH` · `{{6}}` `20`
```
💳 Paga tu reserva para asegurarla

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}
💰 Monto a pagar: {{4}}

Escanea el QR o usa la llave Bre-B: {{5}}

⏳ Tienes {{6}} minutos; pasado ese tiempo el horario se libera.
```

### `reserva_confirmada`
Ejemplos: `Cancha 1` · `sáb 12 dic` · `6 PM a 7 PM`
```
✅ ¡Tu reserva quedó confirmada!

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}

¡Te esperamos!
```

### `mis_reservas`
Ejemplo de `{{1}}`: `sáb 12 dic 6 PM a 7 PM en Cancha 1 · dom 13 dic 5 PM a 6 PM en Cancha 2 · Clase con Laura Gómez jue 17 dic 10 AM a 11 AM`. Las canchas van primero (`<día> <horas> en <cancha>`) y las clases después (`Clase con <instructor> <día> <horas>`).
```
📋 Tus próximas reservas:

{{1}}

Si quieres cancelar alguna, escribe «cancelar».
```

### `cancelacion_ok`
Ejemplos: `Cancha 1` · `sáb 12 dic` · `6 PM a 7 PM`
```
Tu reserva fue cancelada ✅

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}

Cuando quieras, escribe «horarios» para reservar de nuevo.
```

### `clase_confirmada`
Ejemplos: `{{1}}` `Laura Gómez` · `{{2}}` `jue 17 dic` · `{{3}}` `10 AM a 11 AM` · `{{4}}` `Cancha 3`
```
✅ ¡Tu clase quedó confirmada!

🎾 Instructor: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}
🏟️ Cancha: {{4}}

¡Te esperamos!
```
Se envía cuando la clase queda confirmada sin anticipo por pagar. Si hay anticipo, el cliente recibe antes `pago_qr` y, al acreditarse, `pago_recibido`.

### `clase_cancelada`
Ejemplos: `{{1}}` `Laura Gómez` · `{{2}}` `jue 17 dic` · `{{3}}` `10 AM a 11 AM`
```
Tu clase fue cancelada ✅

🎾 Instructor: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}

Cuando quieras, escribe «clases» para reservar de nuevo.
```

### `pago_recibido`
Ejemplos: `{{1}}` `$ 40.000` · `{{2}}` `Cancha 1` · `{{3}}` `sáb 12 dic` · `{{4}}` `6 PM a 7 PM` · `{{5}}` `Saldo pendiente $ 40.000`
```
✅ ¡Recibimos tu pago!

💰 Monto: {{1}}
🏟️ Cancha: {{2}}
📅 Día: {{3}}
🕒 Horario: {{4}}
📌 Estado del pago: {{5}}

¡Gracias por reservar con nosotros!
```
El valor de `{{5}}` es `Saldo pendiente $ X` o `Pagado por completo`.

### `recordatorio_confirmar`
Ejemplos: `Cancha 1` · `sáb 12 dic` · `6 PM a 7 PM`
```
⏰ Recordatorio de tu reserva

🏟️ Cancha: {{1}}
📅 Día: {{2}}
🕒 Horario: {{3}}

¿Confirmas que asistirás?
```
Botones: `Confirmar`, `Cancelar`.
