# Project Logistic

Real-time order queue for an e-commerce warehouse. A NestJS backend keeps the queue and pushes updates over Socket.IO; a Vite + TypeScript dashboard shows it live and simulates QR scans (load, unload, incident).

```
sistema-logistica-ecommerce/
├── backend/    NestJS 11 + Socket.IO
└── frontend/   Vite + TypeScript + socket.io-client
```

## Run locally

Requires Node.js 20+.

```bash
# Terminal 1: backend on http://localhost:3000
cd sistema-logistica-ecommerce/backend
npm install
npm run start:dev

# Terminal 2: frontend on http://localhost:5173
cd sistema-logistica-ecommerce/frontend
npm install
npm run dev
```

The frontend expects the backend at `http://localhost:3000` (hardcoded in `frontend/src/main.ts`).

## API

Base URL: `http://localhost:3000/orders`

| Method | Path        | Body                                           | Description                         |
|--------|-------------|------------------------------------------------|-------------------------------------|
| GET    | `/queue`    |                                                | Current queue, newest update first  |
| POST   | `/`         | `{ "customer": string, "itemsCount": number }` | Create an order (`PREPARANDO`)      |
| PATCH  | `/scan/:id` | `{ "action": "CARGA" \| "DESCARGA" \| "INCIDENCIA" }` | Update an order from a QR scan |

Order IDs look like `QR-97D2`. Unknown IDs return `404` with a `message`.

| Scan action  | Resulting status      |
|--------------|-----------------------|
| `CARGA`      | `LISTO_PARA_DESPACHO` |
| `DESCARGA`   | `ENTREGADO`           |
| `INCIDENCIA` | `INCIDENCIA`          |

## Socket.IO events (server to client)

| Event           | Payload                              | Emitted when                        |
|-----------------|--------------------------------------|-------------------------------------|
| `queue_updated` | `IOrder[]`                           | An order is created or scanned      |
| `order_alert`   | `{ message: string, order: IOrder }` | A scan reports an `INCIDENCIA`      |

`IOrder`: `{ id, customer, itemsCount, status, updatedAt }`

## Status

- Orders are stored **in memory**: they are lost when the backend restarts.
- The `logistica`, `operarios`, `incidencias`, `rutas` and `zonas` modules are scaffolding and not wired to the dashboard yet.
- No automated tests for the `orders` module yet.

## License

MIT
