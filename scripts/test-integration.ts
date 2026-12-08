import { spawn, type ChildProcess } from 'node:child_process';
import * as http from 'node:http';
import path from 'node:path';

const rootDirectory = path.resolve(__dirname, '..');
const baseUrl = 'http://127.0.0.1:4000';
const mockToken = 'mock-token';
const restrictedToken = 'mock-restricted-token';
const environment: NodeJS.ProcessEnv = {
  ...process.env,
  TEST_ENV: 'mock',
  API_TOKEN: mockToken,
  INVALID_TOKEN: 'mock-invalid-token',
  RESTRICTED_TOKEN: restrictedToken,
  BASE_URL: baseUrl,
  DELAY_MS: '0',
  MOCK_TOKEN: mockToken,
  MOCK_RESTRICTED_TOKEN: restrictedToken,
  MOCK_PORT: '4000'
};

function probeMock() {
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

async function waitForMock(server: ChildProcess, getServerError: () => Error | undefined) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const serverError = getServerError();
    if (serverError) throw serverError;
    if (server.exitCode !== null) {
      throw new Error('El mock terminó antes de estar disponible; verifica el puerto 4000.');
    }
    if (await probeMock()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('El mock no respondió en http://127.0.0.1:4000 dentro de 5 segundos.');
}

function runJest(args: string[]): Promise<number> {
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
  const server = spawn(process.execPath, ['mock/server.js'], {
    cwd: rootDirectory,
    env: environment,
    stdio: 'inherit'
  });
  let serverError: Error | undefined;
  server.once('error', (error) => {
    serverError = error;
  });

  try {
    await waitForMock(server, () => serverError);
    const smokeResult = await runJest(['tests/boards/auth.test.ts', '--runInBand']);
    if (smokeResult !== 0) {
      process.exitCode = smokeResult;
      return;
    }

    process.exitCode = await runJest([
      '--selectProjects',
      'api',
      '--runInBand',
      '--testPathIgnorePatterns=tests/boards/auth.test.ts'
    ]);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      server.kill();
      await new Promise((resolve) => server.once('exit', resolve));
    }
  }
}

main();
