# Agent API

Send `X-Agent-Token` (Configuración > Token del agente) on every call. The token identifies the business.
`POST /api/agent/bookings` also needs `Idempotency-Key`: generate one per booking attempt and repeat it only when retrying the same request.
Dates are `yyyy-MM-dd`, hours are integers from 0 to 24, amounts are Colombian pesos.

| Call | Body or query | Returns |
| --- | --- | --- |
| `GET /api/agent/me` | | business name and time zone |
| `GET /api/agent/availability` | `?date=` | courts with advance percentage and free hours with price |
| `POST /api/agent/customers/lookup` | `{phone}` | customer, 404 when unknown |
| `POST /api/agent/customers` | `{fullName, phone}` | customer |
| `POST /api/agent/bookings` | `{courtId, date, startHour, endHour, customerPhone, customerName?}` | booking; `payment.qr` (PNG data URI) and `payment.brebKey` when an advance is due |
| `POST /api/agent/bookings/lookup` | `{phone}` | upcoming bookings of the customer |
| `GET /api/agent/bookings/{id}` | | booking and payment status |
| `POST /api/agent/bookings/{id}/confirm` | `{phone}` | confirmed booking |
| `POST /api/agent/bookings/{id}/cancel` | `{phone}` | cancelled booking |
| `GET /api/agent/pending-confirmations` | `?date=` | bookings waiting for attendance confirmation |

Rules:

- A court with a payment policy holds the hours for 20 minutes while the QR is unpaid. Unpaid bookings are released.
- A paid booking stays `pending` until the customer confirms.
- Cancelling requires the business notice hours (2 by default). Factus Pay offers no refunds.
- A payment status `needsReview` means money arrived after the hours were taken: a person must resolve it.

Errors are `application/problem+json` with a `code`, for example `TIME_CONFLICT`, `CUSTOMER_NOT_FOUND`,
`PAYMENTS_NOT_CONFIGURED`, `PAYMENT_PROVIDER_ERROR`, `PAYMENT_PENDING`, `CANCELLATION_TOO_LATE`.

## Factus Pay

Save the business credentials in Configuración > Factus Pay and paste the webhook URL and key it shows into the Factus panel.
The webhook is not signed by Factus, so every notification is verified against their API before money is recorded.
