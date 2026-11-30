# GOETTEMS Sports — integração API Ninjas

## O que foi alterado
- Substituída a integração antiga da API-Football pela API Ninjas.
- Jogos por data consultados em `/v1/soccermatches`.
- Tabelas em `/v1/soccerstandings`.
- Clubes em `/v1/soccerclubs`.
- Incluídos Brasileirão, Libertadores, Sul-Americana, Premier League, Champions League, La Liga, Bundesliga, Serie A e Ligue 1.
- A interface não mistura mais partidas fictícias com partidas reais.
- A chave é mantida no servidor em `API_NINJAS_KEY`.

## IMPORTANTE sobre o plano
Segundo a documentação da API Ninjas, o plano gratuito cobre fixtures/resultados da temporada atual e tabelas, mas placares atualizados durante o jogo com minuto/score ao vivo são um recurso dos planos pagos. A interface atualiza a consulta a cada 60 segundos, mas isso não transforma dados do plano gratuito em placar ao vivo.

## Publicar para testar no celular
O HTML sozinho não executa `server.js`. É necessário hospedar o projeto completo em um serviço que rode Node.js (por exemplo Render ou Railway).
1. Publique esta pasta em um repositório privado no GitHub.
2. Crie um serviço Web Node no Render/Railway apontando para o repositório.
3. Build command: `npm install`
4. Start command: `npm start`
5. Adicione a variável de ambiente:
   - Name: `API_NINJAS_KEY`
   - Value: sua chave NOVA da API Ninjas.
6. Abra o endereço HTTPS fornecido pela hospedagem no Chrome do celular.

Não cole a chave no `index.html`, no GitHub, nem envie em mensagens. Como a chave anterior foi compartilhada no chat, revogue-a e gere outra antes de publicar.

## Rotas
- `/api/health`
- `/api/matches?date=AAAA-MM-DD`
- `/api/standings?league=libertadores`
- `/api/clubs?league=sudamericana`

## Observações
A cobertura de competições depende do catálogo/plano da API Ninjas. A API de partidas não fornece posse de bola, finalizações e escanteios no endpoint geral; por isso os detalhes não inventam esses dados. Alertas automáticos de gols ainda não foram implementados.
