import { thresholds } from './config/options.js';
export { setup } from './helpers/setup.js';
export { handleSummary } from './helpers/summary.js';
export { journey as default } from './scenarios/journey.js';
export const options = {
  vus: 1, duration: '20s',
  thresholds: thresholds(['register', 'login', 'profile', 'products']),
};
