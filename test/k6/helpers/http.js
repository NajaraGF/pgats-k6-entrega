import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { baseUrl } from '../config/options.js';
export const duration = new Trend('endpoint_duration', true);
export const errors = new Rate('application_errors');
export const requests = new Counter('endpoint_requests');
export const clientErrors = new Counter('client_errors');
export const transportErrors = new Counter('transport_errors');
export function json(response) {
  try { return response.json(); } catch (_) { return null; }
}
export function request(method, path, { body, token, endpoint, expected = 200 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = http.request(method, `${baseUrl}${path}`, body === undefined ? null : JSON.stringify(body), {
    headers, tags: { name: endpoint, endpoint }, timeout: '10s',
  });
  const tags = { endpoint };
  requests.add(1, tags);
  duration.add(response.timings.duration, tags);
  // 4xx e transporte são separados para não atribuir dados inválidos à aplicação.
  errors.add(response.status >= 500, tags);
  clientErrors.add(response.status >= 400 && response.status < 500 ? 1 : 0, tags);
  transportErrors.add(response.status === 0 ? 1 : 0, tags);
  check(response, { [`${endpoint}: status ${expected}`]: r => r.status === expected });
  return response;
}
