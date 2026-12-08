import { thresholds, numberEnv } from './config/options.js';
export { setup } from './helpers/setup.js';
export { handleSummary } from './helpers/summary.js';
export { journey as default } from './scenarios/journey.js';
export const options = {
  stages: [
    { duration: '15s', target: numberEnv('VUS', 5) },
    { duration: '30s', target: numberEnv('VUS', 5) },
    { duration: '15s', target: 0 },
  ],
  thresholds: thresholds(['register', 'login', 'profile', 'products']),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
