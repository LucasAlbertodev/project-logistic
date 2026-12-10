# Logistics: real-world features (Postgres + TypeORM)
Branch: feat/real-world-features · Delivery: ask-on-risk · Runner: jest (backend), tsc (frontend)

## Specs
- S1: "find more features, and add it to seem like a real proyect in life"
- S2: "do it with Postgres + TypeORM via docker-compose"
- S3: Persistence with the existing TypeORM entities (Pedido, Incidencia, Operario) in Postgres, started by docker-compose.
- S4: Validated DTOs and an order lifecycle based on `EstadoPedido`; invalid transitions are rejected; every transition is stored in `historial`.
- S5: Order priority, destination, filters/search, detail with history, stats endpoint.
- S6: Incidents (type, priority, resolve) and operator assignment, with demo seed data.
- S7: QR label per order; Swagger docs at `/api`.
- S8: Dashboard updated (filters, KPIs, detail, incidents, assignment); e2e tests; CI; README/docker docs.

## Tasks
- [x] T1 (S2,S3) infra: docker-compose, env, TypeORM wiring, deps — inline
- [x] T2 (S4,S5) orders core: lifecycle, DTOs, persistence, filters, stats — inline
- [x] T3 (S6) incidents + operators + seed — inline
- [x] T4 (S7) QR + Swagger — inline
- [x] T5 (S8) frontend dashboard — inline
- [x] T6 (S8) tests, CI, docs — inline

## Log
- L1 (2026-12-10): "find more features, and add it to seem like a real proyect in life"
- L2 (2026-12-10): "do it with Postgres + TypeORM via docker-compose"
- L3 (2026-12-10): Verified: tsc (backend, frontend) OK; jest 13/13; e2e 9/9 on Postgres (logistica_test); dashboard checked in headless Brave via DevTools protocol (live connection, KPIs, advance, create, detail modal, XSS escaped).
- L4 (2026-12-10): Found and fixed during verification: timestamp time-zone mismatch (DB session zone), Socket.IO CORS lost when two gateways share one server (CorsIoAdapter), entities barrel file named " index.ts".
