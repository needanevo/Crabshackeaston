# The Crab Shack of Easton — POS System (PRD)

## Original Problem Statement
Build a full POS system for The Crab Shack of Easton, MD. Replace paper-ticket workflow with:
- POS terminal at front counter (touch, large buttons, qty-on-hand, big keypad)
- Kitchen back-of-house touch screen (ticket board, tap-to-progress)
- Customer-facing "order ready" display screen
- Online ordering integrated with the same order flow
- Inventory + fluid market pricing (updates back → instantly visible on POS)
- QuickBooks CSV export
- Real-time KPIs, line-graph trends, top sellers, COGS, hourly volume
- Settings & inventory button in lower-right of every touch screen
- Aesthetic must match crabshackofeaston.com (yellow, Old Bay red, coastal)

## User Preferences
- All flows in MVP (POS + KDS + Front + Online + Inventory + Analytics)
- Payment: STUB API (customer will select processor later)
- QuickBooks: CSV export (no OAuth for MVP)
- Receipts: Browser print (thermal receipt CSS); ESC/POS network next phase
- Design: match Crab Shack Easton brand

## Architecture
- Backend: FastAPI + Motor(MongoDB), all routes prefixed `/api`
- Frontend: React (CRACO) + Tailwind + shadcn/ui + Recharts + Sonner + SWR polling for real-time
- Payments: stubbed `/api/payments/charge` returning fake txn IDs
- QuickBooks: `/api/reports/quickbooks-csv?days=N`

## Implemented (2026-02)
- ✅ 6 routes: `/`, `/pos`, `/kds`, `/front`, `/order`, `/admin`
- ✅ Product / Category CRUD with market-price flag & price-history log
- ✅ Order lifecycle: pending → paid → preparing → ready → completed
- ✅ POS: large product tiles, qty-on-hand badge, big keypad modal, live cart
- ✅ KDS: 3-column Kanban board (Incoming / In Progress / Ready) with tap-to-progress
- ✅ Front Display: giant order numbers pulsing when READY
- ✅ Online Order: public menu, cart, name/phone, "pay at pickup"
- ✅ Admin: KPI cards, 14-day revenue line chart, top sellers, hourly bar chart, inline-edit inventory & pricing, price history log, QuickBooks CSV download
- ✅ Receipt: printable thermal-style component (window.print)
- ✅ Seed data: 21 products / 6 categories from Crab Shack menu
- ✅ Neo-brutalist coastal design (yellow, Old Bay red, navy, parchment, Arvo + Lato)
- ✅ Fixed Settings FAB on every touch screen
- ✅ Deployment readiness confirmed by deployment_agent (PASS)

## Backlog / Next
### P0
- End-to-end testing pass (testing_agent_v3)
- Real payment processor integration once customer decides (Stripe/Square/Clover)
### P1
- ESC/POS thermal printer network integration
- QuickBooks OAuth direct sync
- Employee login / shift reports
- Kiosk mode (self-serve simplified POS)
- WebSocket real-time (replace 2s polling)
### P2
- SMS "order ready" texts (Twilio)
- Customer loyalty / phone lookup
- Multi-location support
