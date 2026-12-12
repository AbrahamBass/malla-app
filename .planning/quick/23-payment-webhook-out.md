# Quick 23: outgoing webhook when a payment is settled

When Factus confirms a payment (PaymentSettlement marks it Paid) the API calls a per-business URL (configured in Settings, with a secret header) so n8n can send the "pago recibido" template. Retried through the existing job queue; payload carries ids only (booking id, payment id, amount, customer phone for routing), no sensitive data.
Status: planned, not built.
