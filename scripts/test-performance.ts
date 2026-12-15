import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDirectory = path.resolve(__dirname, '..');
const environment: NodeJS.ProcessEnv = {
  ...process.env,
  BASE_URL: 'http://127.0.0.1:4000',
  API_TOKEN: 'mock-token',
  MOCK_TOKEN: 'mock-token',
  MOCK_PORT: '4000'
};

function run(command: string, args: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: rootDirectory,
      env: environment,
      stdio: 'inherit',
      shell: process.platform === 'win32'
    });
    child.once('error', reject);
    child.once('exit', (code) => resolve(code ?? 1));
  });
}

async function main() {
  const server = spawn(process.execPath, ['mock/server.js'], {
    cwd: rootDirectory,
    env: environment,
    stdio: 'inherit'
  });

  await new Promise((resolve) => setTimeout(resolve, 300));
  const scenarios = [
    ['low-load', 'low-load.yml'],
    ['moderate-load', 'moderate-load.yml'],
    ['medium-load', 'medium-load.yml'],
    ['high-load', 'high-load.yml'],
    ['stress-test', 'stress-test.yml']
  ] as const;

  try {
    for (const [name, file] of scenarios) {
      const artillery = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      const result = await run(artillery, [
        'artillery',
        'run',
        `performance/scenarios/${file}`,
        '--output',
        `performance/reports/${name}.json`
      ]);
      if (result !== 0) {
        process.exitCode = result;
        return;
      }
    }
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      server.kill();
      await new Promise((resolve) => server.once('exit', resolve));
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
  process.exitCode = 1;
});
