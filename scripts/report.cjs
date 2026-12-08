const fs = require('node:fs');
const path = require('node:path');
function report(directory) {
  const summary = JSON.parse(fs.readFileSync(path.join(directory, 'summary.json'), 'utf8'));
  const metadata = JSON.parse(fs.readFileSync(path.join(directory, 'metadata.json'), 'utf8'));
  const metrics = summary.metrics;
  const counter = name => metrics[name]?.values?.count ?? 0;
  const metric = (name, endpoint, field) => metrics[`${name}{endpoint:${endpoint}}`]?.values?.[field];
  const paths = { products: 'GET /products?page=1&limit=10', search: 'GET /search/products?q=Notebook|Headphone|Livro&page=1&limit=10', orders: 'GET /orders (Bearer token obtido em setup)' };
  let findings = 0;
  const rows = Object.entries(paths).map(([endpoint, request]) => {
    const avg = metric('endpoint_duration', endpoint, 'avg');
    const rate = metric('application_errors', endpoint, 'rate');
    const count = metric('endpoint_requests', endpoint, 'count');
    const exceeded = count > 0 && (avg > 400 || rate > 0.01);
    if (exceeded) findings++;
    return `| ${request} | ${count ?? 'sem amostra'} | ${avg === undefined ? '—' : avg.toFixed(2)} | ${rate === undefined ? '—' : (rate * 100).toFixed(2)} | ${exceeded ? 'Acima do SLO' : count > 0 ? 'Dentro do SLO' : 'Não medido'} |`;
  });
  const clients = counter('client_errors'), transport = counter('transport_errors'), dropped = counter('dropped_iterations');
  const eligible = metadata.mode === 'open' && [0, 99].includes(metadata.status.code) && clients === 0 && transport === 0 && dropped === 0 && findings >= 2;
  const md = `# Evidências de performance — ${metadata.mode}\n\n` +
    `Execução real iniciada em ${metadata.start}, encerrada em ${metadata.end}.\n\n` +
    `Ambiente: ${metadata.platform}; ${metadata.cpu}; ${metadata.cpuCount} CPUs; Node ${metadata.node}; ${metadata.k6}. API local: ${metadata.baseUrl}.\n\n` +
    `## Resultados por endpoint\n\nSLO do enunciado: média ≤ 400 ms e erros da aplicação ≤ 1%. Erros da aplicação correspondem a HTTP 5xx.\n\n` +
    `| Requisição | Amostras | Média (ms) | HTTP 5xx (%) | Avaliação |\n|---|---:|---:|---:|---|\n${rows.join('\n')}\n\n` +
    `Erros HTTP 4xx: ${clients}. Falhas de transporte: ${transport}. Iterações descartadas: ${dropped}. Código de saída: ${metadata.status.code}.\n\n` +
    `${eligible ? 'Foram medidos pelo menos dois endpoints acima do SLO, sem 4xx, falhas de transporte ou iterações descartadas. As métricas sustentam o bônus neste ambiente e nesta carga.' : 'O bônus ainda não está comprovado por esta execução conforme os critérios de validação deste projeto. Revise amostras, falhas e carga antes de entregar.'}\n\n` +
    `## Requisições e reprodução\n\nExecute npm ci, instale k6 e rode npm run perf:${metadata.mode}. O runner inicia uma instância nova da API. Configuração: \n\n\`\`\`json\n${JSON.stringify(metadata.configuration, null, 2)}\n\`\`\`\n\n` +
    `No modelo aberto, test/k6/open.js envia uma requisição por iteração, alternando catálogo, busca e listagem de pedidos. O token vem de POST /auth/login no setup. As consultas de pedidos não criam pedidos nem disputam estoque. A massa externa define os termos da busca.\n\n` +
    `## Arquivos de evidência\n\n- [Web dashboard nativo](dashboard.html)\n- [Métricas e thresholds](summary.json)\n- [Log da execução](execution.log)\n- [Configuração e hashes do código](metadata.json)\n\n` +
    `Os resultados são do ambiente local registrado; não representam um serviço de produção. O HTML deve ser baixado e aberto no navegador; a visualização de código do GitHub não executa HTML.\n`;
  fs.writeFileSync(path.join(directory, 'evidencias.md'), md);
}
module.exports = { report };
if (require.main === module) report(process.argv[2]);
