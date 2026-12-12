# Quick 14: booking payments, finishing and status look

API:
- Booking detail returns payments, paid and pending balance.
- `POST /api/bookings/{id}/payments`: method (cash, card terminal, transfer) + amount; amount never exceeds pending balance; cash/card write a paid cash movement; transfer creates a Factus Pay collection and returns the QR (QR also stored for later sending to the customer - sending is NOT implemented yet).
- Finish (Completed) only when the booking is fully paid and has started.
Web:
- Booking detail dialog redesigned: icons, colored status tags, payment progress, add-payment form (method + amount), QR display, blue primary actions.
- Status badges with color and icon on blocks, legend and dialog.

Status: done. Transfers create a Factus collection and store the QR; sending the QR to the customer is NOT implemented. Pending QR charges count against the balance for 20 minutes.
