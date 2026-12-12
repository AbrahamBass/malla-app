# Quick 20: Factus minimum charge back to 1.000

The official Factus Pay docs (pay-developers.factus.com.co, "Crear un recaudo" and FAQ) state amount min 1.000 and max 12.100.000 COP. Quick 18 had raised the minimum to 10.000 from an assumption; the default is back to 1.000 (`Factus:MinimumCharge`), in the API and in the web form.
Status: done. A 3.000 charge failing is therefore NOT explained by the minimum: with quick 18 the real Factus message is logged and returned (PAYMENT_PROVIDER_REJECTED), so the next failure will say why. Other doc facts: only one active token per Factus user (calling /auth again invalidates the previous token), `expiration` is in seconds.
