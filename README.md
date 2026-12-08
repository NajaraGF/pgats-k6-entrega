# PGATS — Testes de performance com k6

Autora: Najara Guiland Ferraz. Disciplina: Automação de Testes de Performance.

Projeto baseado na [API de eCommerce indicada pelo professor](https://github.com/tiagotaq/ecommerce_performance_lab_api). O código original da API foi preservado em `src/`; os testes de performance ficam em `test/k6/`. A API usa dados em memória e não precisa de MongoDB, contas externas ou credenciais pessoais. A documentação original está em [docs/API-ORIGINAL.md](docs/API-ORIGINAL.md).

## Estado desta entrega

Smoke e modelo fechado passaram. O modelo aberto completou 4.864 iterações e registrou três endpoints acima do SLO. Consulte a [evidência](reports/2026-12-08T23-22-05-830Z-open/evidencias.md) e baixe o [dashboard](reports/2026-12-08T23-22-05-830Z-open/dashboard.html).

## Requisitos

- Node.js 18 ou superior e npm (recomendado Node 24).
- k6 0.57 ou superior com web dashboard nativo. [Instalação oficial](https://grafana.com/docs/k6/latest/set-up/install-k6/).
- Acesso à internet para instalar as dependências. Após a instalação, a API e os testes usam somente o computador local.

No macOS com Homebrew:

```sh
brew install k6
```

No Windows, instale o k6 conforme o guia oficial. Os comandos npm abaixo são os mesmos nos dois sistemas. Os scripts Node não dependem de bash.

## Como executar a partir de uma cópia limpa

1. Clone o repositório do trabalho ou extraia o ZIP e entre na pasta que contém este README e `package.json`.
2. Instale exatamente as versões do lockfile:

```sh
npm ci
k6 version
```

3. Execute uma verificação de baixo volume:

```sh
npm run perf:smoke
```

4. Execute os modelos fechado e aberto, separadamente:

```sh
npm run perf:closed
npm run perf:open
```

Cada comando inicia uma **nova instância local da API** na porta 3333, espera a rota `/status`, executa o k6, gera os arquivos e encerra a API. Não é necessário executar `npm start` antes. A porta deve estar livre: o runner recusa executar contra um processo que já esteja usando a porta.

O modo smoke dura aproximadamente 20 segundos; fechado, 60 segundos; aberto, 75 segundos mais o tempo de conclusão das requisições. A preparação adiciona alguns segundos. O modelo aberto usa mais recursos e busca identificar os limites didáticos da API.

Também é possível executar os testes funcionais originais da API com `npm test`.

## Onde estão os resultados

Cada execução cria `reports/DATA-HORA-MODO/` contendo:

| Arquivo | Finalidade |
|---|---|
| `dashboard.html` | Exportação do web dashboard nativo do k6, para anexar na plataforma. |
| `summary.json` | Métricas agregadas reais, amostras e thresholds. |
| `execution.log` | Saída da execução. |
| `metadata.json` | Versões, configuração, ambiente, hashes do código e código de saída. |
| `evidencias.md` | Documento do bônus calculado com os dados da execução. |

O runner configura `K6_WEB_DASHBOARD=true`, `K6_WEB_DASHBOARD_EXPORT`, período de agregação de 1 segundo e porta do dashboard `-1`. Assim o processo não fica esperando uma janela do dashboard fechar. O HTML exportado é o relatório nativo; `evidencias.md` não o substitui. Baixe o HTML e abra-o em um navegador: a visualização de código do GitHub não renderiza o relatório.

## Os 13 conceitos exigidos

| Conceito | Local e aplicação |
|---|---|
| 1. Ramp-up e ramp-down | `test/k6/closed.js`: `stages` sobe de 0 a 5 VUs em 15s, mantém 5 por 30s e desce a 0 em 15s. `open.js` também usa estágios de taxa. |
| 2. Think time (`sleep`) | `test/k6/scenarios/journey.js`: pausas após consultar o perfil e o catálogo, controladas por `THINK_TIME`. |
| 3. Checks | `helpers/http.js`: status esperado em toda requisição; `journey.js`: token, identidade do perfil e produtos; `open.js`: formato da lista. Checks não interrompem sozinhos o teste; um threshold de checks avalia o conjunto. |
| 4. Thresholds | `config/options.js`: duração média ≤ 400ms e falhas HTTP ≤ 1%, métricas por endpoint, ausência de 4xx e falhas de transporte. Modelo aberto exige zero iterações descartadas. |
| 5. Dados dinâmicos únicos | `helpers/data.js`: e-mail combina identificador da execução, cenário, VU e iteração. `journey.js` cadastra um usuário novo por jornada. O identificador da execução combina timestamp e componente aleatório. |
| 6. Reaproveitamento de respostas | `helpers/setup.js` reutiliza token do login nas requisições de `open.js`. A jornada fechada também usa seu próprio token de login para consultar `/users/me` e verifica o e-mail retornado. |
| 7. Variáveis de ambiente | `config/options.js` e runner: `BASE_URL`, `VUS`, `RATE`, `PREALLOCATED_VUS`, `MAX_VUS`, `THINK_TIME`; `OUT_DIR` define a saída do resumo. |
| 8. Arquivo externo e SharedArray | `helpers/data.js` carrega `data/usuarios.json` via `SharedArray`; nomes alimentam cadastros e termos alimentam a busca no modelo aberto. |
| 9. Função setup | `helpers/setup.js`, reexportada pelos scripts: verifica a API, cadastra um usuário de preparação, autentica e retorna token/runId. Falha imediatamente se a preparação não funcionar. |
| 10. Métricas customizadas | `helpers/http.js`: Trend `endpoint_duration`, Rate `application_errors`, Counters `endpoint_requests`, `client_errors` e `transport_errors`; `journey.js`: Counter `completed_journeys`. |
| 11. Modelo fechado | `closed.js`: quantidade de VUs definida por `stages`; cada VU espera as respostas e o think time antes de iniciar a próxima jornada. |
| 12. Modelo aberto | `open.js`: executor `ramping-arrival-rate`, com meta padrão de 90 iterações/s. Cada iteração envia uma requisição, alternando três endpoints. A taxa configurada é de chegada, e a taxa efetivamente atingida deve ser conferida nas métricas. Não há sleep ao fim da iteração. |
| 13. Modularização | Entradas `smoke.js`, `closed.js`, `open.js`; configuração em `config/`; massa em `data/`; funções reutilizáveis em `helpers/`; jornada em `scenarios/`. |

## Configuração

O arquivo `.env.example` documenta valores locais; ele **não é carregado automaticamente**. Exporte as variáveis ou configure-as no terminal. Não são necessárias senhas pessoais.

macOS/Linux:

```sh
VUS=3 THINK_TIME=2 npm run perf:closed
RATE=90 PREALLOCATED_VUS=240 MAX_VUS=300 npm run perf:open
BASE_URL=http://127.0.0.1:3334 npm run perf:smoke
```

PowerShell:

```powershell
$env:RATE = '90'
npm run perf:open
Remove-Item Env:RATE
```

`BASE_URL` no runner aceita apenas HTTP local. `K6_BIN` permite indicar o caminho de um executável k6 que não esteja no PATH. Para chamar k6 diretamente, inicie a API separadamente, configure `BASE_URL` para a porta usada e rode `k6 run test/k6/closed.js` na raiz; a exportação HTML automática é feita pelos comandos npm recomendados.

## Bônus: metodologia e limites

O modelo aberto distribui a carga entre:

- `GET /products?page=1&limit=10`;
- `GET /search/products?q=TERMO&page=1&limit=10`;
- `GET /orders`, autenticado com o token do setup.

As requisições são válidas. Consultar pedidos de um usuário sem pedidos retorna lista vazia válida. Não há compras concorrentes, consumo de estoque ou compartilhamento de carrinho nesta carga.

Em `src/utils/performance.js`, a API original prevê perfis de lentidão e erros em função das requisições recebidas na janela de um segundo. **Isso orienta o teste, mas não é evidência suficiente para receber o bônus.** O relatório deve mostrar pelo menos dois endpoints com média superior a 400ms e/ou erros de aplicação superiores a 1% em uma execução real.

`application_errors` conta HTTP 5xx; 4xx e falhas de transporte são métricas separadas. O relatório automatizado só declara os critérios do bônus atendidos no modo aberto com pelo menos dois endpoints medidos acima do SLO, zero 4xx, zero falhas de transporte, zero iterações descartadas e término normal ou por thresholds. Se houver iterações descartadas, o gerador pode estar sem capacidade de manter a carga; investigar o ambiente antes de concluir.

Os thresholds permanecem no SLO do enunciado. O teste aberto pode terminar com código 99 porque encontrou degradação. Isso é diferente de falha de instalação, erro de sintaxe ou API indisponível. Não relaxe os limites para ocultar o problema. Avalie métricas e logs.

## Checklist antes da entrega

- [ ] Executar `npm ci` e `npm test` em uma cópia limpa.
- [ ] Executar smoke e modelo fechado; investigar qualquer falha inesperada.
- [ ] Executar modelo aberto e revisar amostras, carga atingida e evidências do bônus.
- [ ] Abrir o HTML real e verificar que os gráficos carregam.
- [ ] Publicar código e a pasta da execução escolhida em um repositório GitHub público da autora.
- [ ] Abrir a URL do repositório em janela anônima, sem login.
- [ ] Clonar esse repositório em outra pasta e seguir este README para reproduzir a execução.
- [ ] Atualizar a seção de estado deste README com os resultados realmente validados.
- [ ] Enviar na plataforma a URL pública, o arquivo `dashboard.html` e o documento `evidencias.md` do bônus, se comprovado.

Prazo informado no enunciado: 13/12/2026 às 23:59:59. Não enviar somente localhost, um caminho do computador ou a URL do repositório original do professor.

## Referências

- [Web dashboard nativo do k6](https://grafana.com/docs/k6/latest/results-output/web-dashboard/)
- [Ramping arrival rate](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-arrival-rate/)
- [API original](https://github.com/tiagotaq/ecommerce_performance_lab_api)
