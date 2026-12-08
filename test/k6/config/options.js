export const baseUrl = (__ENV.BASE_URL || 'http://127.0.0.1:3333').replace(/\/$/, '');
export function numberEnv(name, fallback, min = 1) {
  const value = Number(__ENV[name] === undefined ? fallback : __ENV[name]);
  if (!Number.isFinite(value) || value < min) throw new Error(`${name} inválida`);
  return value;
}
export const endpoints = ['products', 'search', 'orders'];
export function thresholds(names, open = false) {
  const result = {
    checks: ['rate>=0.99'],
    http_req_duration: ['avg<=400'],
    http_req_failed: ['rate<=0.01'],
    client_errors: ['count==0'],
    transport_errors: ['count==0'],
  };
  for (const endpoint of names) {
    result[`endpoint_duration{endpoint:${endpoint}}`] = ['avg<=400'];
    result[`application_errors{endpoint:${endpoint}}`] = ['rate<=0.01'];
    result[`endpoint_requests{endpoint:${endpoint}}`] = ['count>0'];
  }
  if (open) result.dropped_iterations = ['count==0'];
  return result;
}
