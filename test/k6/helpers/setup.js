import { fail } from 'k6';
import { request, json } from './http.js';
export function setup() {
  const health = request('GET', '/status', { endpoint: 'status' });
  if (health.status !== 200 || json(health)?.status !== 'ok') fail('API local indisponível');
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const user = { name: 'Preparacao k6', email: `setup-${runId}@example.test`, password: 'TesteLocal123!' };
  const register = request('POST', '/auth/register', { body: user, endpoint: 'setup_register', expected: 201 });
  if (register.status !== 201) fail('Falha no cadastro de preparação');
  const login = request('POST', '/auth/login', { body: user, endpoint: 'setup_login' });
  const token = json(login)?.token;
  if (login.status !== 200 || !token) fail('Falha na autenticação de preparação');
  return { token, runId };
}
