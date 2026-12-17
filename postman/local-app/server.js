// Local copy of the DummyJSON products API for the Lab 7 load tests (cloud vs local).
// The products are downloaded once from dummyjson.com to data/products.json, so both apps return the same data.
//   node server.js                 -> http://localhost:3000, no rate limit
//   RATE_LIMIT=20 node server.js   -> answers 429 after 20 requests per second, like a real API
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const RATE_LIMIT = Number(process.env.RATE_LIMIT || 0);
const DATA = path.join(__dirname, 'data', 'products.json');

async function loadProducts() {
  if (!fs.existsSync(DATA)) {
    const res = await fetch('https://dummyjson.com/products?limit=0');
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
    fs.writeFileSync(DATA, JSON.stringify((await res.json()).products));
  }
  return JSON.parse(fs.readFileSync(DATA, 'utf8'));
}

// same rules as DummyJSON: limit=0 returns everything, select keeps only some fields
function listProducts(products, query) {
  const limit = Number(query.get('limit') ?? 30);
  const skip = Number(query.get('skip') ?? 0);
  const select = query.get('select')?.split(',');
  const page = products
    .slice(skip, limit === 0 ? undefined : skip + limit)
    .map((p) => (select ? Object.fromEntries(['id', ...select].map((k) => [k, p[k]])) : p));
  return { products: page, total: products.length, skip, limit: page.length };
}

let windowStart = Date.now();
let count = 0;
function limited() {
  if (!RATE_LIMIT) return false;
  if (Date.now() - windowStart >= 1000) {
    windowStart = Date.now();
    count = 0;
  }
  count += 1;
  return count > RATE_LIMIT;
}

loadProducts().then((products) => {
  http
    .createServer((req, res) => {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const send = (status, body, headers = {}) => {
        res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
        res.end(JSON.stringify(body));
      };
      if (limited()) return send(429, { message: 'Too many requests' }, { 'Retry-After': '1' });
      if (req.method === 'GET' && url.pathname === '/products')
        return send(200, listProducts(products, url.searchParams));
      const one = url.pathname.match(/^\/products\/(\d+)$/);
      if (req.method === 'GET' && one) {
        const product = products.find((p) => p.id === Number(one[1]));
        return product
          ? send(200, product)
          : send(404, { message: `Product with id '${one[1]}' not found` });
      }
      return send(404, { message: 'Not found' });
    })
    .listen(PORT, () =>
      console.log(
        `Local products API on http://localhost:${PORT} (${products.length} products, rate limit ${RATE_LIMIT || 'off'})`
      )
    );
});
