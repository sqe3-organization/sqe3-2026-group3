// Request manager (Singleton). Every HTTP request of the framework goes through this one instance.
const axios = require('axios');
const { config } = require('../utils/env');
const { logger } = require('./logger');
const { wait } = require('../utils/wait');

const BODY_LOG_LIMIT = 2000;
// network errors where the request never got an answer and trying again makes sense.
// A timeout (ECONNABORTED) is not retried: the server may still be working on it.
const RETRY_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN', 'EPIPE']);
const MAX_RETRY_AFTER_MS = 30000;
const short = (body) => {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return text && text.length > BODY_LOG_LIMIT ? `${text.slice(0, BODY_LOG_LIMIT)}...` : text;
};

class RequestManager {
  static #instance = null;
  static #creating = false;

  // returns always the same object
  static getInstance() {
    if (!RequestManager.#instance) {
      RequestManager.#creating = true;
      RequestManager.#instance = new RequestManager();
      RequestManager.#creating = false;
    }
    return RequestManager.#instance;
  }

  constructor() {
    if (!RequestManager.#creating) {
      throw new Error('RequestManager is a singleton, use RequestManager.getInstance()');
    }
    this.client = axios.create({
      baseURL: config.api.baseUrl,
      headers: { 'Content-Type': 'application/json', ...config.api.headers },
      timeout: config.api.timeoutMs,
      // the tests check the status code, so 4xx and 5xx must not throw
      validateStatus: () => true
    });
    logger.debug(`Request manager created for ${config.api.baseUrl} (env ${config.env})`);
  }

  // name: short text for the logs, for example the GraphQL operation
  // Network errors and 429 (rate limit) are tried again config.retries times, the rest is returned as it is.
  // retries: 0 sends the request only once (performance tests want to see the 429, not hide it)
  async send({
    method = 'post',
    url = '',
    data,
    headers = {},
    name = url,
    retries = config.retries
  }) {
    const verb = method.toUpperCase();
    logger.debug(`--> ${verb} ${name} body: ${short(data)}`);
    let response;
    let start;
    for (let attempt = 1; ; attempt++) {
      const canRetry = attempt <= retries;
      start = Date.now();
      try {
        response = await this.client.request({ method, url, data, headers });
      } catch (error) {
        if (canRetry && RETRY_CODES.has(error.code)) {
          logger.warn(`${verb} ${name} failed with ${error.code}, retry ${attempt} of ${retries}`);
          await wait(config.retryDelayMs * attempt);
          continue;
        }
        logger.error(
          `${verb} ${name} failed without response: ${error.code || ''} ${error.message}`
        );
        throw error;
      }
      if (response.status === 429 && canRetry) {
        const retryAfter = Number(response.headers['retry-after']) * 1000;
        const delay =
          retryAfter >= 0
            ? Math.min(retryAfter, MAX_RETRY_AFTER_MS)
            : config.retryDelayMs * attempt;
        logger.warn(
          `${verb} ${name} returned 429 (rate limit), retry ${attempt} of ${retries} in ${delay} ms`
        );
        await wait(delay);
        continue;
      }
      break;
    }
    response.duration = Date.now() - start;

    logger.http(`${verb} ${name} -> ${response.status} (${response.duration} ms)`, {
      status: response.status,
      duration: response.duration
    });
    logger.debug(`<-- ${name} body: ${short(response.data)}`);
    if (response.status >= 500) logger.error(`${name} returned ${response.status}`);
    if (response.duration > config.maxResponseTimeMs) {
      logger.warn(
        `${name} took ${response.duration} ms, the limit is ${config.maxResponseTimeMs} ms`
      );
    }
    return response;
  }

  post(url, data, options = {}) {
    return this.send({ ...options, method: 'post', url, data });
  }

  get(url, options = {}) {
    return this.send({ ...options, method: 'get', url });
  }
}

module.exports = { RequestManager };
