import exec from 'k6/execution';
import { check } from 'k6';
import { endpoints, thresholds, numberEnv } from './config/options.js';
import { request, json } from './helpers/http.js';
import { users } from './helpers/data.js';
export { setup } from './helpers/setup.js';
export { handleSummary } from './helpers/summary.js';
export const options = {
  scenarios: {
    throughput: {
      executor: 'ramping-arrival-rate', startRate: 3, timeUnit: '1s',
      preAllocatedVUs: numberEnv('PREALLOCATED_VUS', 240),
      maxVUs: numberEnv('MAX_VUS', 300),
      stages: [
        { duration: '10s', target: 10 },
        { duration: '15s', target: numberEnv('RATE', 90) },
        { duration: '40s', target: numberEnv('RATE', 90) },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '15s',
    },
  },
  thresholds: thresholds(endpoints, true),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
export default function (data) {
  const i = exec.scenario.iterationInTest;
  const endpoint = endpoints[i % endpoints.length];
  const row = users[i % users.length];
  const paths = {
    products: '/products?page=1&limit=10',
    search: `/search/products?q=${encodeURIComponent(row.search)}&page=1&limit=10`,
    orders: '/orders',
  };
  const response = request('GET', paths[endpoint], { endpoint, token: data.token });
  if (response.status === 200) check(response, { [`${endpoint}: items é array`]: r => Array.isArray(json(r)?.items) });
  // Uma requisição por iteração; o executor controla as chegadas, sem sleep no final.
}
