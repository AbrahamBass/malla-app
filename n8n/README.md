# Agente de reservas por WhatsApp (n8n)

`sportta-whatsapp-agent.workflow.json` reemplaza el flujo anterior. Importa el archivo en n8n (Workflows → Import from file).

## Principios
- **La IA no escribe al cliente.** Solo clasifica el texto en una intención (`disponibilidad`, `mis_reservas`, `cancelar`, `clases`, `ayuda`, `desconocido`) y extrae la fecha. Todo lo que ve el cliente sale del nodo **Plantillas**.
- **Reservar no usa IA**: el cliente toca una fila de la lista de horarios y el identificador de la fila (`BOOK|cancha|fecha|inicio|fin`) lleva todo.
- **Los botones llevan el id de la reserva** (`CONFIRM|id`, `CANCEL|id`), no la fecha. Lo mismo en las clases (`INSTR|`, `CDAY|`, `CHOUR|`, `COFFER|`, `CCANCEL|`).
- Se habla únicamente con la API de este repositorio (`/api/agent/*`).

## Credenciales (crear en n8n)
| Nombre | Tipo | Cabecera |
| --- | --- | --- |
| `Sportta agent token` | Header Auth | `X-Agent-Token` = token de Configuración → Token del agente |
| `WhatsApp Cloud token` | Header Auth | `Authorization` = `Bearer <token permanente de la app de Meta>` |
| `Sportta webhook secret` | Header Auth | `X-Webhook-Secret` = secreto que muestra Configuración → Notificaciones del agente |

Ya reutiliza las credenciales de tu instancia para el disparador de WhatsApp, Redis y DeepSeek; si tus ids son otros, vuelve a elegirlas en esos nodos.

## Valores a cambiar
En los nodos **Config chat**, **Config pagos** y **Config recordatorios**:
- `apiBase`: URL pública del API terminada en `/api/agent` (ej. `https://api.tudominio.com/api/agent`).
- `phoneNumberId`: el id del número de WhatsApp Business que envía los mensajes.
- `graphVersion`: versión de la Graph API (por defecto `v21.0`).

## Aviso de pago (webhook del API)
1. En la web: Configuración → **Notificaciones del agente**, pega la URL de producción del nodo **Webhook pagos** (`https://<tu-n8n>/webhook/sportta-pagos`) y guarda.
2. Copia el secreto que se muestra una sola vez en la credencial `Sportta webhook secret`.
3. Cuando Factus confirma un pago, el API envía `payment.settled` (o `payment.needs_review`) y el flujo manda la plantilla `pago_recibido` (o `pago_en_revision`). Si el envío falla se reintenta hasta 6 veces.

## Recordatorios
El disparador **Cada hora** consulta las reservas que esperan confirmación del cliente y avisa de las que empiezan en las próximas 3 horas (una sola vez por reserva).

## Plantillas
Crea y aprueba en Meta las plantillas de [PLANTILLAS.md](PLANTILLAS.md) (idioma `es`). Las listas de horarios y de reservas a cancelar son mensajes interactivos, no plantillas: Meta los permite dentro de las 24 horas siguientes al último mensaje del cliente. El menú (`menu_bienvenida` y `no_entendido`) ahora tiene **4** botones: `Ver horarios`, `Mis reservas`, `Cancelar reserva`, `Clases`.

## Clases
El cuarto botón del menú, `Clases` (`MENU|CLASES`), o un texto como «quiero una clase de pádel» (intención `clases`, sin fecha) abren el flujo de clases. Todo se resuelve con los ids de los botones, sin IA:
1. **Instructores**: `GET /api/agent/classes/instructors`. El nodo **Paginar instructores** parte la lista de 5 en 5 y manda un mensaje por instructor (foto como encabezado, `*Nombre* · Categoría`, bio, «Desde $ X» con la oferta más barata y el botón `Ver horarios` = `INSTR|id`). Si hay más de 5, un mensaje final con el botón `Ver más` (`INSTRPAGE|<inicio>`). Sin instructores: plantilla `sin_clases`.
2. **Día**: `INSTR|id` responde con una lista de los próximos 7 días (fecha de hoy en America/Bogota); cada fila es `CDAY|instructor|yyyy-MM-dd`.
3. **Hora**: `CDAY|...` consulta `GET /api/agent/classes/availability` y responde con una lista de horas (máximo 10) con `Individual $ … · Grupal $ … · N cupos`; fila `CHOUR|instructor|fecha|hora`. Sin cupos: plantilla `sin_horarios_clase`.
4. **Tipo de clase**: `CHOUR|...` vuelve a consultar la disponibilidad. Si la hora tiene **una sola** oferta se reserva de inmediato; si tiene varias (hasta 3) salen botones (`Individual`, `Grupal (3 cupos)`) con id `COFFER|instructor|fecha|hora|oferta`.
5. **Reserva**: `POST /api/agent/classes/bookings` con `Idempotency-Key` = id del mensaje de WhatsApp (el mismo nodo **API crear reserva** que usan las canchas: **Preparar reserva** decide la ruta y el cuerpo). Cliente nuevo: se pide el nombre (`pedir_nombre`), se guarda el id (`BOOK|…` o `COFFER|…`) 10 minutos en Redis y se reintenta con el nombre. Si queda `held` con QR se sube el QR y se envía `pago_qr` (cancha = «Clase con <instructor>», 20 minutos); el aviso de pago llega por el mismo webhook `payment.settled` (`pago_recibido`). Si queda `confirmed` sin pago: `clase_confirmada`. Errores: `CLASS_FULL`, `TIME_CONFLICT`, `CLASS_OFFER_MISMATCH` → `clase_no_disponible`; `ALREADY_ENROLLED` → `clase_ya_inscrito`; el resto → `error_tecnico`; 402 → `servicio_no_disponible`.
6. **Mis reservas / Cancelar**: las clases se suman a la línea de `mis_reservas` («Clase con <nombre> <día> <horas>») y a la lista de cancelar (fila `CCANCEL|id`, máximo 10 filas entre canchas y clases, ordenadas por fecha). `CCANCEL|id` consulta primero las clases del cliente (para poder nombrar la clase) y luego `POST /api/agent/classes/bookings/{id}/cancel`: 204 → `clase_cancelada`; 409 `CANCELLATION_TOO_LATE` → `cancelacion_tardia`; 404 → `error_tecnico`. El anticipo no se devuelve.

**Qué necesita aprobación de Meta** (ver [PLANTILLAS.md](PLANTILLAS.md)): las plantillas nuevas `clase_confirmada`, `clase_cancelada`, `clase_no_disponible`, `clase_ya_inscrito`, `sin_clases` y `sin_horarios_clase`, y los cambios de `menu_bienvenida` y `no_entendido` (ahora con el botón `Clases`). Las tarjetas de instructores, la lista de días, la lista de horas y los botones de tipo de clase son mensajes interactivos y no se aprueban, pero solo se pueden enviar dentro de las 24 horas desde el último mensaje del cliente. La foto del instructor debe ser una URL https pública (Meta la descarga). Los recordatorios de clase no están incluidos.

## Probar sin dinero
Usa el simulador oficial de Factus: https://pay-api-sandbox.factus.com.co/simulator (nunca pagues un QR de sandbox con tu banco). Genera el cobro desde WhatsApp o desde la modal de la reserva, escanea el QR con el simulador y elige "Sin error".

## Suscripción vencida
Cuando la suscripción del negocio está vencida o suspendida, el API responde `402` con el código `SUBSCRIPTION_BLOCKED` a todas las llamadas del agente. El flujo contesta con la plantilla `servicio_no_disponible` (créala en Meta como las demás) y no crea reservas. Al pagar, todo vuelve a funcionar sin tocar el flujo.

## Notas
- El **mínimo** de un cobro por Factus es 10.000 COP (configurable con `Factus:MinimumCharge` en el API).
- Los teléfonos de 10 dígitos (clientes creados por recepción) se envían con prefijo 57.
- Si el cliente es nuevo, el flujo le pide el nombre (plantilla `pedir_nombre`), lo guarda 10 minutos en Redis y reintenta la reserva con ese nombre.
- El nodo **Esperar** junta los mensajes seguidos del cliente durante unos segundos antes de interpretarlos.
