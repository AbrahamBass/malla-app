# Quick 13: customer search and new booking dialog

API: `GET /api/customers?search=&page=&pageSize=` paged, filtered through a query entity (like CashQuery), match by name or phone (normalized text), tenant scoped.
Web: new booking dialog gets an autocomplete (debounced ~300 ms after the user stops typing, never per keystroke); the booking can only be created once a customer is selected (existing customer; creating a new one stays possible with name + phone). Redesigned dialog: header icon, colors, clear sections.

Status: done. Migration BookingPaymentsAndCustomerSearch adds customers.search_text (backfilled). Autocomplete is debounced 300 ms, min 2 characters. Creating a new customer inline is still possible.
