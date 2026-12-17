// Unit tests of the request manager. They use a local server, so they do not need monday.com or a token.
const http = require('node:http');
const { RequestManager } = require('../request-manager');
const { logger } = require('../logger');
const { config } = require('../../utils/env');

describe('RequestManager (Singleton)', () => {
  let server;
  let baseUrl;
  let received;
  const attempts = {};

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        received = { method: req.method, url: req.url, headers: req.headers, body };
        attempts[req.url] = (attempts[req.url] ?? 0) + 1;
        const first = attempts[req.url] === 1;
        // closes the connection without an answer (ECONNRESET in the client)
        if (req.url === '/reset-always' || (req.url === '/reset-once' && first))
          return req.socket.destroy();
        if (req.url === '/limited-always' || (req.url === '/limited-once' && first)) {
          res.writeHead(429, {
            'Content-Type': 'application/json',
            ...(first && { 'Retry-After': '0' })
          });
          return res.end('{"error_message":"Rate limit exceeded"}');
        }
        if (req.url === '/hang') return; // never answers, for the timeout
        const delay = req.url === '/slow' ? config.maxResponseTimeMs + 50 : 0;
        const status = { '/missing': 404, '/broken': 500 }[req.url] ?? 200;
        if (req.url === '/text') {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          return res.end('plain text answer');
        }
        setTimeout(() => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              path: req.url,
              method: req.method,
              long: req.url === '/long' ? 'x'.repeat(3000) : undefined
            })
          );
        }, delay);
      });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(
    () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      })
  );

  afterEach(() => jest.restoreAllMocks());

  describe('one instance', () => {
    test('getInstance always returns the same object', () => {
      expect(RequestManager.getInstance()).toBe(RequestManager.getInstance());
    });

    test('new RequestManager() is not allowed', () => {
      expect(() => new RequestManager()).toThrow('use RequestManager.getInstance()');
    });

    test('the client uses the settings of the environment', () => {
      const { defaults } = RequestManager.getInstance().client;
      expect(defaults.baseURL).toBe(config.api.baseUrl);
      expect(defaults.timeout).toBe(config.api.timeoutMs);
    });
  });

  describe('send', () => {
    test('post returns the response with its duration', async () => {
      const res = await RequestManager.getInstance().post(`${baseUrl}/items`, { name: 'x' });
      expect(res.status).toBe(200);
      expect(res.data).toEqual({ path: '/items', method: 'POST' });
      expect(res.duration).toBeGreaterThanOrEqual(0);
    });

    test('get sends a GET without body', async () => {
      const res = await RequestManager.getInstance().get(`${baseUrl}/me`);
      expect(res.data.method).toBe('GET');
      expect(received.body).toBe('');
    });

    test('the body is sent as JSON with the headers of the environment', async () => {
      await RequestManager.getInstance().post(`${baseUrl}/items`, { name: 'AT - item' });
      expect(JSON.parse(received.body)).toEqual({ name: 'AT - item' });
      expect(received.headers['content-type']).toContain('application/json');
      expect(received.headers['api-version']).toBe(config.api.headers['API-Version']);
    });

    test('the headers of the request are added to the default ones', async () => {
      await RequestManager.getInstance().post(
        `${baseUrl}/items`,
        {},
        { headers: { Authorization: 'unit-token' } }
      );
      expect(received.headers.authorization).toBe('unit-token');
      expect(received.headers['api-version']).toBe(config.api.headers['API-Version']);
    });

    test('send without method uses POST and the url as the name in the logs', async () => {
      const httpLog = jest.spyOn(logger, 'http');
      const res = await RequestManager.getInstance().send({
        url: `${baseUrl}/items`,
        data: { a: 1 }
      });
      expect(res.data.method).toBe('POST');
      expect(httpLog.mock.calls[0][0]).toContain(`POST ${baseUrl}/items -> 200`);
    });

    test('a response that is not JSON is returned as text', async () => {
      const debug = jest.spyOn(logger, 'debug');
      const res = await RequestManager.getInstance().get(`${baseUrl}/text`, { name: 'text' });
      expect(res.data).toBe('plain text answer');
      expect(debug).toHaveBeenCalledWith('<-- text body: plain text answer');
    });

    test('a 404 does not throw, the test decides what to check', async () => {
      const res = await RequestManager.getInstance().get(`${baseUrl}/missing`);
      expect(res.status).toBe(404);
    });
  });

  describe('logs', () => {
    test('every request writes one http line with the status and the duration', async () => {
      const httpLog = jest.spyOn(logger, 'http');
      await RequestManager.getInstance().post(`${baseUrl}/items`, {}, { name: 'create_item' });
      expect(httpLog).toHaveBeenCalledTimes(1);
      expect(httpLog.mock.calls[0][0]).toMatch(/^POST create_item -> 200 \(\d+ ms\)$/);
      expect(httpLog.mock.calls[0][1]).toEqual({ status: 200, duration: expect.any(Number) });
    });

    test('a 5xx is logged as error but returned', async () => {
      const error = jest.spyOn(logger, 'error');
      const res = await RequestManager.getInstance().get(`${baseUrl}/broken`, { name: 'broken' });
      expect(res.status).toBe(500);
      expect(error).toHaveBeenCalledWith('broken returned 500');
    });

    test('a response slower than maxResponseTimeMs is logged as warn', async () => {
      const warn = jest.spyOn(logger, 'warn');
      await RequestManager.getInstance().get(`${baseUrl}/slow`, { name: 'slow' });
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(`the limit is ${config.maxResponseTimeMs} ms`)
      );
    });

    test('a fast response does not write a warn', async () => {
      const warn = jest.spyOn(logger, 'warn');
      await RequestManager.getInstance().get(`${baseUrl}/me`);
      expect(warn).not.toHaveBeenCalled();
    });

    test('long bodies are cut in the debug log', async () => {
      const debug = jest.spyOn(logger, 'debug');
      await RequestManager.getInstance().get(`${baseUrl}/long`, { name: 'long' });
      const line = debug.mock.calls
        .map(([message]) => message)
        .find((message) => message.startsWith('<-- long'));
      expect(line.endsWith('...')).toBe(true);
      expect(line.length).toBeLessThan(2100);
    });
  });

  describe('errors without response', () => {
    test('a timeout throws and is logged as error', async () => {
      const error = jest.spyOn(logger, 'error');
      await expect(
        RequestManager.getInstance().get(`${baseUrl}/hang`, { name: 'hang' })
      ).rejects.toThrow(/timeout/);
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('hang failed without response: ECONNABORTED')
      );
    });

    test('a server that is not there throws ECONNREFUSED', async () => {
      const error = jest.spyOn(logger, 'error');
      await expect(
        RequestManager.getInstance().get('http://127.0.0.1:9/me', { name: 'down' })
      ).rejects.toMatchObject({ code: 'ECONNREFUSED' });
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('down failed without response: ECONNREFUSED')
      );
    });
  });

  describe('retries (config.retries)', () => {
    test('a connection reset is tried again and the second answer is returned', async () => {
      const warn = jest.spyOn(logger, 'warn');
      const res = await RequestManager.getInstance().get(`${baseUrl}/reset-once`, {
        name: 'reset'
      });
      expect(res.status).toBe(200);
      expect(attempts['/reset-once']).toBe(2);
      expect(warn).toHaveBeenCalledWith(
        `GET reset failed with ECONNRESET, retry 1 of ${config.retries}`
      );
    });

    test('when every attempt is reset it throws after the retries', async () => {
      const error = jest.spyOn(logger, 'error');
      await expect(
        RequestManager.getInstance().get(`${baseUrl}/reset-always`, { name: 'reset' })
      ).rejects.toMatchObject({ code: 'ECONNRESET' });
      expect(attempts['/reset-always']).toBe(config.retries + 1);
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('reset failed without response: ECONNRESET')
      );
    });

    test('a 429 waits the Retry-After of the server and tries again', async () => {
      const warn = jest.spyOn(logger, 'warn');
      const res = await RequestManager.getInstance().get(`${baseUrl}/limited-once`, {
        name: 'limited'
      });
      expect(res.status).toBe(200);
      expect(attempts['/limited-once']).toBe(2);
      expect(warn).toHaveBeenCalledWith(
        `GET limited returned 429 (rate limit), retry 1 of ${config.retries} in 0 ms`
      );
    });

    test('a 429 that does not go away is returned to the test', async () => {
      const res = await RequestManager.getInstance().get(`${baseUrl}/limited-always`);
      expect(res.status).toBe(429);
      expect(attempts['/limited-always']).toBe(config.retries + 1);
    });

    test('with retries 0 a 429 is returned at once (performance tests)', async () => {
      attempts['/limited-always'] = 0;
      const res = await RequestManager.getInstance().get(`${baseUrl}/limited-always`, {
        retries: 0
      });
      expect([res.status, attempts['/limited-always']]).toEqual([429, 1]);
    });

    test('a timeout is not tried again', async () => {
      attempts['/hang'] = 0;
      await expect(RequestManager.getInstance().get(`${baseUrl}/hang`)).rejects.toMatchObject({
        code: 'ECONNABORTED'
      });
      expect(attempts['/hang']).toBe(1);
    });
  });
});
