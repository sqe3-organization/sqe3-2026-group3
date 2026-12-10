# Load tests with Postman (Lab 7)

## Local products API

A small copy of the DummyJSON products API, used to compare the same load test in the cloud and locally.
No dependencies, only Node 22.

```bash
node server.js                         # http://localhost:3000
RATE_LIMIT=20 PORT=3001 node server.js # answers 429 (Retry-After: 1) after 20 requests per second
```

The first start downloads the products from dummyjson.com to `data/` (ignored by Git).
Routes: `GET /products?limit=&skip=&select=` and `GET /products/:id`.

## Collections

- `collections/load-products`: 10, 100 and all the products (194). `BASE_URL` chooses the app:
  `environments/load-local.environment.yaml`, `load-local-limited.environment.yaml` or `load-cloud.environment.yaml`.
- `collections/load-monday`: three read only queries of monday.com (small `me`, medium `boards`, large `__schema`).
  Use the monday.com environment with your `API_TOKEN` (never commit it).

Run from the `postman/` folder with the Postman CLI (one minute each):

```bash
postman performance run collections/load-products -e environments/load-local.environment.yaml --load-profile fixed --peak-vu 1 --duration 1
postman performance run collections/load-products -e environments/load-local.environment.yaml --load-profile fixed --peak-vu 10 --duration 1
postman performance run collections/load-products -e environments/load-local.environment.yaml --load-profile ramp-up --base-vu 1 --peak-vu 20 --duration 1
postman performance run collections/load-products -e environments/load-local-limited.environment.yaml --load-profile fixed --peak-vu 10 --duration 1
```

Only GET requests and GraphQL queries: the load never creates or changes data.
