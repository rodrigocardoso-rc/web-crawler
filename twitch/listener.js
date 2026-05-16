const tmi = require('tmi.js');
const { addMessage } = require('../models/Messages');

function listener(channels) {
  const client = new tmi.Client({
    options: { debug: true },
    connection: { reconnect: true, secure: true },
    channels: channels,
  });

  client.connect();

  client.on('message', (channel, tags, message, self) => {
    if (self) return;

    let canal = ''

    const author =
      tags['display-name'] ||
      tags['username'] ||
      "Unknown";

    switch (true) {
      case channel.includes('gaules'):
        canal = 'Gaules';
        break;
      case channel.includes('baiano'):
        canal = 'Baiano';
        break;
      case channel.includes('loud_coringa'):
        canal = 'Coringa';
        break;
      case channel.includes('tck10'):
        canal = 'TCK';
        break;
      default:
        return;
    }

    addMessage({
      platform: "TWITCH",
      channel: canal,
      message,
      author,
      timestamp: new Date().toISOString(),
    });
  });

  client.on('error', (error) => {
    throw new Error(`Twitch chat error: ${error.message}`);
  });
}

module.exports = listener