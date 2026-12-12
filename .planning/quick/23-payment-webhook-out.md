# Quick 23: outgoing webhook when a payment is settled

When Factus confirms a payment (PaymentSettlement marks it Paid) the API calls a per-business URL (configured in Settings, with a secret header) so n8n can send the "pago recibido" template. Retried through the existing job queue; payload carries ids only (booking id, payment id, amount, customer phone for routing), no sensitive data.
Status: done. `GET/PUT/DELETE /api/agent-webhook` (admin), secret generated on save and shown once, stored sealed; PaymentSettlement queues an `agent.notify` job (retried up to 6 times) sending `payment.settled` or `payment.needs_review` with `X-Webhook-Secret`, `X-Event` and `X-Delivery-Id`. Web: "Notificaciones del agente (n8n)" card in Settings. Migration AgentWebhook. 9 API tests and web specs.
