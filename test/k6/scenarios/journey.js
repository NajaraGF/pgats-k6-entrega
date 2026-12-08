import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { uniqueUser } from '../helpers/data.js';
import { request, json } from '../helpers/http.js';
import { numberEnv } from '../config/options.js';
const completed = new Counter('completed_journeys');
export function journey(data) {
  const user = uniqueUser(data.runId);
  const register = request('POST', '/auth/register', { endpoint: 'register', body: user, expected: 201 });
  if (register.status !== 201) return;
  const login = request('POST', '/auth/login', { endpoint: 'login', body: user });
  const token = json(login)?.token;
  if (!check(login, { 'login: token recebido': r => r.status === 200 && typeof token === 'string' && token.length > 0 })) return;
  const me = request('GET', '/users/me', { endpoint: 'profile', token });
  check(me, { 'perfil pertence ao usuário cadastrado': r => json(r)?.email === user.email });
  sleep(numberEnv('THINK_TIME', 1, 0));
  const products = request('GET', '/products?page=1&limit=10', { endpoint: 'products' });
  const items = json(products)?.items;
  check(products, { 'catálogo contém produtos': () => Array.isArray(items) && items.length > 0 });
  if (me.status === 200 && products.status === 200) completed.add(1);
  sleep(numberEnv('THINK_TIME', 1, 0));
}
