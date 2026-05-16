# Web Crawler — Monitor de Chat de Lives

Coleta e armazena mensagens de chat ao vivo do **Twitch**, **YouTube** e **Kick** no MongoDB.

## Arquitetura

```
run-all.js
├── kick/server.js    (porta 3001) — scraper de chat via Puppeteer
├── twitch/server.js  (porta 3002) — listener de IRC via tmi.js
└── youtube/server.js (porta 3003) — scraper de chat via Puppeteer

server.js             (porta 3000) — API REST para consultar as mensagens salvas
```

Cada serviço de plataforma conecta ao MongoDB e salva todas as mensagens com autor, canal, plataforma e timestamp. Streams offline são reprocessados automaticamente a cada 10 minutos.

## Requisitos

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/) (Atlas na nuvem ou instância local)
- Ambiente com interface gráfica (o Puppeteer roda em modo não-headless para Kick e YouTube)

## Configuração

### 1. Clonar e instalar dependências

```bash
git clone <url-do-repo>
cd web-crawler
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e preencha com sua URI do MongoDB:

```bash
cp .env.example .env
```

Edite o `.env`:

```
MONGODB_URI=mongodb+srv://USUARIO:SENHA@cluster.mongodb.net/BANCO?appName=APP
```

Para o utilitário de sincronização, configure também (opcional — padrão: `mongodb://127.0.0.1:27017/local_db`):

```
LOCAL_MONGODB_URI=mongodb://127.0.0.1:27017/BANCO
```

### 3. Configurar canais

Edite o [config.js](config.js) e adicione os streamers que deseja monitorar:

```js
module.exports = {
  kick: [
    { name: "NomeDoStreamer", channel: "https://kick.com/slug-do-streamer" },
  ],

  twitch: [
    "nomeDoCanal",
  ],

  youtube: [
    { name: "NomeDoStreamer", channel: "https://www.youtube.com/@Handle/live" },
  ],
};
```

## Execução

### Iniciar todos os crawlers

```bash
npm run start:all
# ou
node run-all.js
```

Inicia um processo por plataforma. Os logs das três aparecem no mesmo console.

### Iniciar apenas a API REST

```bash
npm start
# ou
node server.js
```

### Iniciar as plataformas individualmente

```bash
node kick/server.js
node twitch/server.js
node youtube/server.js
```

## API REST

URL base: `http://localhost:3000`

| Método | Endpoint | Parâmetros | Descrição |
|--------|----------|------------|-----------|
| GET | `/amountMessages` | — | Total de mensagens no banco |
| GET | `/amountMessagesByName` | `name=<canal>` | Total de mensagens de um canal específico |
| GET | `/amountMessagesByPlatform` | `platform=<TWITCH\|YOUTUBE\|KICK>` | Total de mensagens por plataforma |

Cada serviço de plataforma também expõe:

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/onlineStreams` | Streams atualmente ao vivo e sendo monitoradas |
| GET | `/offlineStreams` | Streams offline aguardando nova tentativa |

## Utilitário de sincronização

Copia todos os documentos do MongoDB na nuvem para uma instância local, removendo duplicatas:

```bash
npm run sync
```

Requer `MONGODB_URI` (nuvem) e `LOCAL_MONGODB_URI` (local) definidos no `.env`.

## Modelo de dados

```js
{
  platform:  String,  // "KICK" | "TWITCH" | "YOUTUBE"
  channel:   String,  // nome do canal/streamer
  message:   String,  // texto da mensagem
  author:    String,  // nome de usuário
  timestamp: Date,
}
```

## Licença

ISC
