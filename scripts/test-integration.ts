import { spawn, type ChildProcess } from 'node:child_process';
import * as http from 'node:http';
import * as net from 'node:net';
import path from 'node:path';

const rootDirectory = path.resolve(__dirname, '..');
const mockToken = 'mock-token';
const restrictedToken = 'mock-restricted-token';

function getAvailablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') {
        probe.close();
        reject(new Error('No se pudo determinar un puerto disponible para el mock.'));
        return;
      }

      probe.close((error) => {
        if (error) reject(error);
        else resolve(address.port);
      });
    });
  });
}

function createEnvironment(baseUrl: string, port: number): NodeJS.ProcessEnv {
  return {
    ...process.env,
    TEST_ENV: 'mock',
    API_TOKEN: mockToken,
    INVALID_TOKEN: 'mock-invalid-token',
    RESTRICTED_TOKEN: restrictedToken,
    BASE_URL: baseUrl,
    DELAY_MS: '0',
    MOCK_TOKEN: mockToken,
    MOCK_RESTRICTED_TOKEN: restrictedToken,
    MOCK_PORT: String(port)
  };
}

function probeMock(baseUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    let body = '';
    const request = http.get(baseUrl, { headers: { Authorization: mockToken } }, (response) => {
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
      });
      response.on('end', () => {
        resolve(response.statusCode === 200 && body.includes('Operación no soportada por el mock'));
      });
    });

    request.setTimeout(500, () => request.destroy());
    request.on('error', () => resolve(false));
  });
}

async function waitForMock(
  server: ChildProcess,
  getServerError: () => Error | undefined,
  baseUrl: string
) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const serverError = getServerError();
    if (serverError) throw serverError;
    if (server.exitCode !== null) {
      throw new Error(`El mock terminó antes de estar disponible en ${baseUrl}.`);
    }
    if (await probeMock(baseUrl)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`El mock no respondió en ${baseUrl} dentro de 5 segundos.`);
}

function runJest(args: string[], environment: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((resolve, reject) => {
    const jest = spawn(
      process.execPath,
      [path.join(rootDirectory, 'node_modules/jest/bin/jest.js'), ...args],
      { cwd: rootDirectory, env: environment, stdio: 'inherit' }
    );
    jest.once('error', reject);
    jest.once('exit', (code) => resolve(code ?? 1));
  });
}

async function main() {
  let server: ChildProcess | undefined;
  try {
    const port = await getAvailablePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const environment = createEnvironment(baseUrl, port);
    server = spawn(process.execPath, ['mock/server.js'], {
      cwd: rootDirectory,
      env: environment,
      stdio: 'inherit'
    });

    let serverError: Error | undefined;
    server.once('error', (error) => {
      serverError = error;
    });

    await waitForMock(server, () => serverError, baseUrl);
    const smokeResult = await runJest(['tests/boards/auth.test.ts', '--runInBand'], environment);
    if (smokeResult !== 0) {
      process.exitCode = smokeResult;
      return;
    }

    process.exitCode = await runJest(
      [
        '--selectProjects',
        'api',
        '--runInBand',
        '--testPathIgnorePatterns=tests/boards/auth.test.ts'
      ],
      environment
    );
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  } finally {
    const runningServer = server;
    if (runningServer && runningServer.exitCode === null && runningServer.signalCode === null) {
      runningServer.kill();
      await new Promise((resolve) => runningServer.once('exit', resolve));
    }
  }
}

main();
