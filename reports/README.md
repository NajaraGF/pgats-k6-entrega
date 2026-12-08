# Evidências de execução

Ainda não há execução k6 comprovada neste pacote inicial. Não confundir análise do código com resultados medidos.

`npm run perf:smoke`, `npm run perf:closed` e `npm run perf:open` criam uma subpasta datada contendo:
- `dashboard.html`: web dashboard nativo exportado pelo k6;
- `summary.json`: métricas agregadas e thresholds;
- `execution.log`: saída real do k6;
- `metadata.json`: ambiente, versão, configuração e código de saída;
- `evidencias.md`: relatório calculado a partir das métricas reais.

Antes da entrega, versionar no GitHub o relatório da execução escolhida e anexar o dashboard HTML na plataforma. Não enviar apenas este README.
