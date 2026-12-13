# Agente de reservas por WhatsApp (n8n)

`sportta-whatsapp-agent.workflow.json` reemplaza el flujo anterior. Importa el archivo en n8n (Workflows → Import from file).

## Principios
- **La IA no escribe al cliente.** Solo clasifica el texto en una intención (`disponibilidad`, `mis_reservas`, `cancelar`, `ayuda`, `desconocido`) y extrae la fecha. Todo lo que ve el cliente sale del nodo **Plantillas**.
- **Reservar no usa IA**: el cliente toca una fila de la lista de horarios y el identificador de la fila (`BOOK|cancha|fecha|inicio|fin`) lleva todo.
- **Los botones llevan el id de la reserva** (`CONFIRM|id`, `CANCEL|id`), no la fecha.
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
Crea y aprueba en Meta las plantillas de [PLANTILLAS.md](PLANTILLAS.md) (idioma `es`). Las listas de horarios y de reservas a cancelar son mensajes interactivos, no plantillas: Meta los permite dentro de las 24 horas siguientes al último mensaje del cliente.

## Probar sin dinero
Usa el simulador oficial de Factus: https://pay-api-sandbox.factus.com.co/simulator (nunca pagues un QR de sandbox con tu banco). Genera el cobro desde WhatsApp o desde la modal de la reserva, escanea el QR con el simulador y elige "Sin error".

## Suscripción vencida
Cuando la suscripción del negocio está vencida o suspendida, el API responde `402` con el código `SUBSCRIPTION_BLOCKED` a todas las llamadas del agente. El flujo contesta con la plantilla `servicio_no_disponible` (créala en Meta como las demás) y no crea reservas. Al pagar, todo vuelve a funcionar sin tocar el flujo.

## Notas
- El **mínimo** de un cobro por Factus es 10.000 COP (configurable con `Factus:MinimumCharge` en el API).
- Los teléfonos de 10 dígitos (clientes creados por recepción) se envían con prefijo 57.
- Si el cliente es nuevo, el flujo le pide el nombre (plantilla `pedir_nombre`), lo guarda 10 minutos en Redis y reintenta la reserva con ese nombre.
- El nodo **Esperar** junta los mensajes seguidos del cliente durante unos segundos antes de interpretarlos.
