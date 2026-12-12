# Quick 18: Factus charge errors and minimum amount

Problem: creating a transfer charge of 3.000 failed with a 500 (JsonException '<'): Factus answered with its HTML login page because the request lacked `Accept: application/json` and HttpClient followed the redirect, so the real validation message was hidden. The failed payment stayed Pending and kept the balance reserved.
- Send `Accept: application/json` and do not follow redirects; read Factus' JSON message (validation) and turn it into a clear domain error.
- Any provider failure (including unreadable responses) marks the payment Failed and returns 502, never 500.
- Minimum chargeable amount becomes configurable (`Factus:MinimumCharge`, default 10.000), shared by the agent flow and staff transfers; web disables transfer below it and explains why.

Status: done. Real Factus validation messages are surfaced (PAYMENT_PROVIDER_REJECTED, 422); minimum charge 10.000 is only a configured default (Factus:MinimumCharge) and has not been confirmed against the sandbox yet. An unknown collection (404) is now treated as failed so orphan payments stop retrying.
