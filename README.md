# Web Crawler — Live Stream Chat Monitor

Collects and stores live chat messages from **Twitch**, **YouTube**, and **Kick** streams into MongoDB.

## Architecture

```
run-all.js
├── kick/server.js    (port 3001) — Puppeteer-based chat scraper
├── twitch/server.js  (port 3002) — IRC listener via tmi.js
└── youtube/server.js (port 3003) — Puppeteer-based chat scraper

server.js             (port 3000) — REST API for querying stored messages
```

Each platform service connects to MongoDB and saves every chat message with its author, channel, platform, and timestamp. Offline streams are retried automatically every 10 minutes.

## Requirements

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/) (Atlas cloud or local instance)
- A display / desktop environment (Puppeteer runs in non-headless mode for Kick and YouTube)

## Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd web-crawler
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your MongoDB URI:

```bash
cp .env.example .env
```

Edit `.env`:

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/DATABASE?appName=APP
```

For the sync utility, also set (optional — defaults to `mongodb://127.0.0.1:27017/local_db`):

```
LOCAL_MONGODB_URI=mongodb://127.0.0.1:27017/DATABASE
```

### 3. Configure channels

Edit [config.js](config.js) and add the streamers you want to monitor:

```js
module.exports = {
  kick: [
    { name: "StreamerName", channel: "https://kick.com/streamer-slug" },
  ],

  twitch: [
    "channelname",
  ],

  youtube: [
    { name: "StreamerName", channel: "https://www.youtube.com/@Handle/live" },
  ],
};
```

## Running

### Start all platform crawlers

```bash
npm run start:all
# or
node run-all.js
```

This spawns one process per platform. Logs from all three are printed to the same console.

### Start the REST API server

```bash
npm start
# or
node server.js
```

### Start platforms individually

```bash
node kick/server.js
node twitch/server.js
node youtube/server.js
```

## REST API

Base URL: `http://localhost:3000`

| Method | Endpoint | Query params | Description |
|--------|----------|--------------|-------------|
| GET | `/amountMessages` | — | Total message count in the database |
| GET | `/amountMessagesByName` | `name=<channel>` | Message count for a specific channel |
| GET | `/amountMessagesByPlatform` | `platform=<TWITCH\|YOUTUBE\|KICK>` | Message count for a platform |

Each platform service also exposes:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/onlineStreams` | Currently monitored live streams |
| GET | `/offlineStreams` | Streams currently offline / retrying |

## Sync utility

Copies all documents from the cloud MongoDB to a local MongoDB instance, deduplicating on the way:

```bash
npm run sync
```

Requires both `MONGODB_URI` (cloud) and `LOCAL_MONGODB_URI` (local) to be set in `.env`.

## Data model

```js
{
  platform:  String,  // "KICK" | "TWITCH" | "YOUTUBE"
  channel:   String,  // channel/streamer name
  message:   String,  // chat message text
  author:    String,  // username
  timestamp: Date,
}
```

## License

ISC
