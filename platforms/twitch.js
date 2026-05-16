const tmi = require('tmi.js');
const { addMessage } = require('../models/Messages');

function listenToTwitchChat(name, channel) {
  console.log(`🟪 Abrindo Twitch: ${name}`);

  // Twitch connection options
  const client = new tmi.Client({
    options: { debug: true },
    connection: { reconnect: true, secure: true },
    channels: [channel], // e.g. 'xqc'
  });

  client.connect();
  console.log(`🟪 Connected to twitch chat: ${name}`);

  // Listen for new chat messages
  client.on('message', (channel, tags, message, self) => {
    if (self) return;

    addMessage({
      platform: "TWITCH",
      channel: name,
      message,
      timestamp: new Date().toISOString(),
    });
  });

  client.on('error', (error) => {
    throw new Error(`Twitch chat error for ${name}: ${error.message}`);
  });
}

module.exports = listenToTwitchChat;
