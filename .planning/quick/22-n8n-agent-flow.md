# Quick 22: n8n WhatsApp agent flow (redesign)

Decisions (user, 2026-12-12): replies are WhatsApp templates only; the AI never writes to the customer, it only interprets text into an intent plus data; hour/court choice by the customer must be deterministic; the API notifies n8n when a payment settles.
Scope v1: availability and prices, book and pay with QR (image + Bre-B key), my bookings and cancel, automatic notices (payment received, confirmation reminder with Confirmar/Cancelar buttons carrying the booking id).
Out of scope: modifying a booking (cancel and rebook), refunds, human handoff.
Flow: WhatsApp trigger, normalize, Redis buffer, route by type (text goes to the AI interpreter, button replies go straight to the intent, other types get the "solo texto" template), switch by intent, HTTP to /api/agent/* with X-Agent-Token, build the reply, send template. Errors and "no entiendo" send help templates.
Status: design agreed, workflow not built yet. Open point: templates cannot carry dynamic button text, so hour choice is numbered options inside a template variable (one line, separators, no line breaks) and the customer answers with the number (state kept in Redis).
