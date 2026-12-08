import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
export const users = new SharedArray('usuarios externos', () => JSON.parse(open('../data/usuarios.json')));
export function uniqueUser(runId) {
  const row = users[exec.scenario.iterationInTest % users.length];
  return {
    name: row.name,
    email: `k6-${runId}-${exec.scenario.name}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}@example.test`,
    password: 'TesteLocal123!',
  };
}
