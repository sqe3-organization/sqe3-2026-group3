const path = require('node:path');

// env.js reads process.env when it is loaded, so each test loads a new copy
const loadEnv = () => {
  let loaded;
  jest.isolateModules(() => {
    loaded = require('../env');
  });
  return loaded.config;
};

describe('env', () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env = { ...saved };
  });

  test('TEST_ENV chooses the settings file', () => {
    process.env.TEST_ENV = 'ci';
    const config = loadEnv();
    expect(config.env).toBe('ci');
    expect(config.delayBetweenTestsMs).toBe(5000);
  });

  test('without TEST_ENV the default environment is used', () => {
    delete process.env.TEST_ENV;
    expect(loadEnv().env).toBe('default');
  });

  test('a TEST_ENV without file gives a clear error', () => {
    process.env.TEST_ENV = 'staging';
    expect(loadEnv).toThrow(
      'TEST_ENV "staging" does not exist. Create config/environments/staging.json'
    );
  });

  test('the token only comes from MONDAY_TOKEN', () => {
    process.env.MONDAY_TOKEN = 'abc';
    expect(loadEnv().token).toBe('abc');
  });

  test('LOG_LEVEL replaces the level of the file', () => {
    process.env.LOG_LEVEL = 'warn';
    expect(loadEnv().logLevel).toBe('warn');
  });

  test('the config cannot be changed by a test', () => {
    const config = loadEnv();
    expect(Object.isFrozen(config)).toBe(true);
    expect(() => {
      'use strict';
      config.env = 'x';
    }).toThrow(TypeError);
  });

  test('the paths are inside the framework folder', () => {
    const { paths } = loadEnv();
    expect(paths.root).toBe(path.resolve(__dirname, '..', '..'));
    expect(paths.logs).toBe(path.join(paths.root, 'logs'));
    expect(paths.reports).toBe(path.join(paths.root, 'reports'));
  });
});
