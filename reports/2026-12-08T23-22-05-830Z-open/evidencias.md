# Evidências de performance — open

Execução real iniciada em 2026-12-08T23:22:06.144Z, encerrada em 2026-12-08T23:23:21.700Z.

Ambiente: darwin arm64; Apple M1; 8 CPUs; Node v24.11.1; k6 v2.4.0 (commit/devel, go1.27.4, darwin/arm64). API local: http://127.0.0.1:3333.

## Resultados por endpoint

SLO do enunciado: média ≤ 400 ms e erros da aplicação ≤ 1%. Erros da aplicação correspondem a HTTP 5xx.

| Requisição | Amostras | Média (ms) | HTTP 5xx (%) | Avaliação |
|---|---:|---:|---:|---|
| GET /products?page=1&limit=10 | 1622 | 722.31 | 0.00 | Acima do SLO |
| GET /search/products?q=TERMO&page=1&limit=10 | 1621 | 1763.67 | 0.00 | Acima do SLO |
| GET /orders (Bearer token obtido em setup) | 1621 | 52.23 | 26.96 | Acima do SLO |

Erros HTTP 4xx: 0. Falhas de transporte: 0. Iterações descartadas: 0. Código de saída: 99.

Foram medidos pelo menos dois endpoints acima do SLO, sem 4xx, falhas de transporte ou iterações descartadas. As métricas sustentam o bônus neste ambiente e nesta carga.

## Requisições e reprodução

Execute npm ci, instale k6 e rode npm run perf:open. O runner inicia uma instância nova da API. Configuração: 

```json
{
  "VUS": "(padrão do código)",
  "RATE": "(padrão do código)",
  "PREALLOCATED_VUS": "(padrão do código)",
  "MAX_VUS": "(padrão do código)",
  "THINK_TIME": "(padrão do código)"
}
```

No modelo aberto, test/k6/open.js envia uma requisição por iteração, alternando catálogo, busca e listagem de pedidos. O token vem de POST /auth/login no setup. As consultas de pedidos não criam pedidos nem disputam estoque. A massa externa define os termos da busca.

## Arquivos de evidência

- [Web dashboard nativo](dashboard.html)
- [Métricas e thresholds](summary.json)
- [Log da execução](execution.log)
- [Configuração e hashes do código](metadata.json)

Os resultados são do ambiente local registrado; não representam um serviço de produção. O HTML deve ser baixado e aberto no navegador; a visualização de código do GitHub não executa HTML.
