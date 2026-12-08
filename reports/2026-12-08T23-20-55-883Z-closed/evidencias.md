# Evidências de performance — closed

Execução real iniciada em 2026-12-08T23:20:56.194Z, encerrada em 2026-12-08T23:21:58.262Z.

Ambiente: darwin arm64; Apple M1; 8 CPUs; Node v24.11.1; k6 v2.4.0 (commit/devel, go1.27.4, darwin/arm64). API local: http://127.0.0.1:3333.

## Resultados por endpoint

SLO do enunciado: média ≤ 400 ms e erros da aplicação ≤ 1%. Erros da aplicação correspondem a HTTP 5xx.

| Requisição | Amostras | Média (ms) | HTTP 5xx (%) | Avaliação |
|---|---:|---:|---:|---|
| GET /products?page=1&limit=10 | 111 | 60.48 | 0.00 | Dentro do SLO |
| GET /search/products?q=Notebook|Headphone|Livro&page=1&limit=10 | sem amostra | — | — | Não medido |
| GET /orders (Bearer token obtido em setup) | sem amostra | — | — | Não medido |

Erros HTTP 4xx: 0. Falhas de transporte: 0. Iterações descartadas: 0. Código de saída: 0.

O bônus ainda não está comprovado por esta execução conforme os critérios de validação deste projeto. Revise amostras, falhas e carga antes de entregar.

## Requisições e reprodução

Execute npm ci, instale k6 e rode npm run perf:closed. O runner inicia uma instância nova da API. Configuração: 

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
