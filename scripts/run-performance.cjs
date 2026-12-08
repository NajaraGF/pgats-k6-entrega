const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { report } = require('./report.cjs');
const root = path.resolve(__dirname, '..');
const mode = process.argv[2];
if (!['smoke', 'closed', 'open'].includes(mode)) throw new Error('Use smoke, closed ou open');
const k6 = process.env.K6_BIN || 'k6';
const version = spawnSync(k6, ['version'], { encoding: 'utf8' });
if (version.error || version.status !== 0) {
  console.error('k6 não encontrado. Instale pelo guia oficial: https://grafana.com/docs/k6/latest/set-up/install-k6/');
  process.exit(1);
}
const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:3333';
const url = new URL(baseUrl);
if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname) || url.pathname !== '/') {
  throw new Error('Este runner usa uma API local dedicada. BASE_URL deve ser http://127.0.0.1:PORTA');
}
const port = url.port || '80';
let server, test;
let stopping = false;
const stop = () => { if (stopping) return; stopping = true; test?.kill(); server?.kill(); };
process.on('SIGINT', () => { stop(); process.exitCode = 130; });
process.on('SIGTERM', () => { stop(); process.exitCode = 143; });
async function main() {
  // Evita executar contra outra API que já esteja escutando na porta escolhida.
  const net = require('node:net');
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', () => reject(new Error(`Porta ${port} ocupada. Escolha outra via BASE_URL.`)));
    probe.listen(Number(port), '127.0.0.1', () => probe.close(resolve));
  });
  const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + mode;
  const out = path.join(root, 'reports', id);
  fs.mkdirSync(out, { recursive: true });
  const log = fs.createWriteStream(path.join(out, 'execution.log'));
  const capture = chunk => { process.stdout.write(chunk); log.write(chunk); };
  server = spawn(process.execPath, ['src/server.js'], { cwd: root, env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'pipe'] });
  let serverError;
  server.on('error', e => { serverError = e; });
  server.stdout.on('data', capture); server.stderr.on('data', capture);
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (serverError || server.exitCode !== null) throw new Error('API não iniciou. Execute npm ci e confira execution.log.');
      try {
        const response = await fetch(`${baseUrl}/status`, { signal: AbortSignal.timeout(500) });
        if (response.ok && (await response.json()).status === 'ok') { ready = true; break; }
      } catch (_) {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    if (!ready) throw new Error('API não ficou disponível');
    const env = { ...process.env, BASE_URL: baseUrl, OUT_DIR: out,
      K6_WEB_DASHBOARD: 'true', K6_WEB_DASHBOARD_PORT: '-1',
      K6_WEB_DASHBOARD_PERIOD: '1s', K6_WEB_DASHBOARD_EXPORT: path.join(out, 'dashboard.html') };
    const start = new Date().toISOString();
    const status = await new Promise((resolve, reject) => {
      test = spawn(k6, ['run', `test/k6/${mode}.js`], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
      test.stdout.on('data', capture); test.stderr.on('data', capture);
      test.on('error', reject); test.on('close', (code, signal) => resolve({ code, signal }));
    });
    const sourceHashes = {};
    function hashTree(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) hashTree(file);
        else sourceHashes[path.relative(root, file)] = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      }
    }
    hashTree(path.join(root, 'src')); hashTree(path.join(root, 'test/k6'));
    const metadata = { mode, start, end: new Date().toISOString(), k6: version.stdout.trim(), node: process.version,
      platform: `${os.platform()} ${os.arch()}`, cpu: os.cpus()[0]?.model, cpuCount: os.cpus().length,
      baseUrl, status, sourceHashes,
      configuration: Object.fromEntries(['VUS', 'RATE', 'PREALLOCATED_VUS', 'MAX_VUS', 'THINK_TIME'].map(key => [key, process.env[key] || '(padrão do código)'])) };
    fs.writeFileSync(path.join(out, 'metadata.json'), JSON.stringify(metadata, null, 2));
    const summaryPath = path.join(out, 'summary.json');
    if (fs.existsSync(summaryPath)) report(out);
    else console.error('Sem summary.json: execução incompleta. Não usar como entrega.');
    const html = path.join(out, 'dashboard.html');
    if (!fs.existsSync(html) || fs.statSync(html).size === 0) {
      console.error('Dashboard ausente: entrega HTML ainda pendente.');
      process.exitCode = status.code || 1;
    } else process.exitCode = status.code ?? 1;
    console.log(`\nArquivos da execução: ${out}`);
    if (status.code === 99) console.log('Thresholds violados (código 99): revise as evidências; não significa que o teste deixou de executar.');
  } finally { server?.kill(); log.end(); }
}
main().catch(error => { stop(); console.error(error.message); process.exitCode = 1; });
