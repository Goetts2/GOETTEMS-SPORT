# GOETTEMS Sports 1.2 — API Ninjas

Versão baseada no layout escuro da 1.2, com o servidor adaptado para a API Ninjas.

## O que foi mantido e alterado

- Mantido o visual escuro, a navegação e as telas principais da versão 1.2.
- Partidas e resultados consultados pela API Ninjas.
- Classificação e lista de clubes consultadas pelos endpoints oficiais da API Ninjas.
- Atualização manual pelo botão ↻; não há atualização automática para evitar gastar a cota sem necessidade.
- As respostas não são armazenadas em cache pelo servidor.
- A chave é lida somente de `API_NINJAS_KEY` no servidor; ela não fica no HTML.
- Reconhecimento de escudos por nome, com nomes alternativos para clubes conhecidos. Clubes sem correspondência continuam aparecendo com iniciais.

## Competições disponíveis nesta versão

- Brasileirão Série A (`brasileirao`)
- Copa Libertadores (`libertadores`)
- Copa Sul-Americana (`sudamericana`)
- Premier League (`epl`)
- Champions League (`ucl`)
- La Liga (`laliga`)
- Bundesliga (`bundesliga`)
- Serie A italiana (`seriea`)

A API Ninjas não lista atualmente a Copa do Brasil nem o Brasileirão Série B no catálogo consultado. Por isso, essas duas opções continuam visíveis na interface, mas as telas de times e tabela informam que não estão disponíveis. **Não** usamos `serieb` como Brasileirão Série B: esse código corresponde à Serie B italiana.

## Limitações da API

- No plano gratuito, partidas em andamento podem aparecer com o status, mas o placar e o minuto durante o jogo ficam ocultos. O resultado final aparece depois do encerramento. Planos pagos liberam os dados ao vivo.
- A página de preços da API Ninjas informa 3.000 chamadas por mês e limite de 100 chamadas por hora no plano gratuito. Cada atualização da lista principal consulta oito competições (até oito chamadas), além de chamadas separadas ao abrir times ou tabelas. Use o botão ↻ quando precisar atualizar.
- O plano gratuito exige atribuição e não permite cache/armazenamento dos dados; por isso a integração não grava respostas e exibe a atribuição à API Ninjas na interface.
- A API Ninjas não fornece imagens de escudos no endpoint `soccerclubs`. Para alguns clubes conhecidos, o site procura a imagem pelo nome em um CDN público separado (API-Sports). Se não houver correspondência ou a imagem falhar, aparecem as iniciais.
- As estatísticas detalhadas dentro da janela de uma partida continuam demonstrativas; esta integração traz partidas, placares finais, clubes e classificação.
- A data enviada para a API é interpretada pela API Ninjas como o dia da competição no fuso local dela. Em partidas internacionais próximas da meia-noite, a data do calendário pode diferir do dia no Brasil.

## Configurar no Render

1. Abra o serviço do GOETTEMS Sports no Render.
2. Entre em **Environment**.
3. Crie ou atualize a variável `API_NINJAS_KEY` com a chave da sua conta.
4. Salve e faça o deploy.
5. Abra `https://SEU-SITE.onrender.com/api/health`.
   - `provider` deve ser `API Ninjas`.
   - `keyConfigured: true` indica que a variável está presente, mas não comprova sozinha que a chave autentica.
6. Abra `https://SEU-SITE.onrender.com/api/fixtures?date=2026-12-01` para testar uma consulta real. Uma resposta válida contém `provider` e `response`.

**Nunca** coloque a chave no `index.html`, no GitHub ou neste README. Não envie a chave pelo chat.

## Rodar localmente

Requer Node.js 18 ou superior.

```bash
npm install
```

PowerShell:

```powershell
$env:API_NINJAS_KEY="SUA_CHAVE"
npm start
```

Linux/macOS:

```bash
API_NINJAS_KEY="SUA_CHAVE" npm start
```

Abra `http://localhost:3000`.

## Rotas do servidor

- `/api/health` — estado do serviço e competições suportadas.
- `/api/fixtures?date=AAAA-MM-DD` — partidas das competições suportadas para a data indicada.
- `/api/live` — partidas com status `in_progress` no dia atual.
- `/api/teams?league=71` — clubes de uma competição; também aceita o código, por exemplo `brasileirao`.
- `/api/standings?league=brasileirao` — classificação de uma competição.

## Referências oficiais

- [Documentação da API Ninjas — Football (Soccer)](https://api-ninjas.com/api/football)
- [Planos, limites e regras de uso da API Ninjas](https://api-ninjas.com/pricing)
- [Documentação API-Sports — endpoint de equipes e URL de logos](https://api-sports.io/documentation/football/v3)
