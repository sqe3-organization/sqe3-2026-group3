// Read only queries for the performance tests (Lab 7). They are sent once, without retries,
// so a 429 or COMPLEXITY_BUDGET_EXHAUSTED shows up in the numbers instead of being hidden.
// Three sizes of answer, like the Postman load collection: small, medium and large.
const { RequestManager } = require('../../core/request-manager');
const { config } = require('../../utils/env');

const QUERIES = {
  me: '{ me { id name email } }',
  boards:
    '{ boards(limit: 25) { id name state board_kind columns { id title type settings_str } groups { id title } } }',
  schemaTypes: '{ __schema { types { name kind description fields { name description } } } }'
};

const performanceApi = {
  queries: Object.keys(QUERIES),

  async send(name) {
    const res = await RequestManager.getInstance().post(
      '',
      { query: QUERIES[name] },
      {
        headers: { Authorization: config.token },
        name: `perf ${name}`,
        retries: 0
      }
    );
    // monday.com answers 200 with errors (for example the complexity budget), that is an error too
    res.isError = Boolean(res.data?.errors?.length);
    res.size = JSON.stringify(res.data ?? '').length;
    return res;
  }
};

module.exports = { performanceApi };
