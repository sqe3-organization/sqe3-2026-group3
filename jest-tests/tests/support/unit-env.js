// Setup of the unit project: the core is tested with its own environment and a fake token,
// so the unit tests never call monday.com and never use the real token.
process.env.TEST_ENV = 'unit';
process.env.MONDAY_TOKEN = 'unit-token';
delete process.env.LOG_LEVEL;
