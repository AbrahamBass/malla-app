# Quick 22: n8n WhatsApp agent flow (redesign)

Decisions (user, 2026-12-12): replies are WhatsApp templates only; the AI never writes to the customer, it only interprets text into an intent plus data; hour/court choice by the customer must be deterministic; the API notifies n8n when a payment settles.
Scope v1: availability and prices, book and pay with QR (image + Bre-B key), my bookings and cancel, automatic notices (payment received, confirmation reminder with Confirmar/Cancelar buttons carrying the booking id).
Out of scope: modifying a booking (cancel and rebook), refunds, human handoff.
Flow: WhatsApp trigger, normalize, Redis buffer, route by type (text goes to the AI interpreter, button replies go straight to the intent, other types get the "solo texto" template), switch by intent, HTTP to /api/agent/* with X-Agent-Token, build the reply, send template. Errors and "no entiendo" send help templates.
Hour choice: an interactive list message (free-form, allowed inside the 24 h window) with the free hours; the selected row id carries court, date and hours (`BOOK|courtId|date|start|end`), so booking needs no AI. Everything else stays a template.
Status: design agreed, workflow not built yet.
Status: done. `n8n/sportta-whatsapp-agent.workflow.json` (51 nodes, generated and structurally validated; the Plantillas node was exercised with 21 sample cases), `n8n/README.md` (credentials, values to change, webhook, test with the Factus simulator) and `n8n/PLANTILLAS.md` (19 templates for Meta). Not yet imported into a real n8n instance nor run against WhatsApp: expect small adjustments on first import (credentials to select, templates pending Meta approval). Sending uses the Graph API through HTTP nodes so templates, list messages and the QR header image share one sender.
