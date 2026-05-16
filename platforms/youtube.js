const { addMessage } = require('../models/Messages');

// Limite de mensagens recentes para evitar que o Set cresça infinitamente
const MAX_SEEN_SIZE = 5000;

async function listenToYoutubeChat(name, page) {
  console.log(`⏳ YOUTUBE - ${name}`);

  let offline;
  let chatFrame;

  try {
    const p1 = (await page.waitForSelector("iframe#chatframe", { timeout: 60000 })).contentFrame();
    const p2 = page.waitForSelector("#movie_player > div.ytp-offline-slate.ytp-offline-slate-collapsed", { timeout: 60000 });

    const [result1, result2] = await Promise.allSettled([p1, p2]);
    if (result1.status === 'fulfilled') {
      chatFrame = result1.value;
    }
    if (result2.status === 'fulfilled') {
      offline = result2.value;
    }
  } catch (error) { }

  if (offline) {
    throw new Error("Live is offline");
  }

  console.log(`✅ YOUTUBE - ${name}`);

  const seen = new Set();

  while (true) {
    const messages = await chatFrame.evaluate(() => {
      const items = document.querySelectorAll("#items > yt-live-chat-text-message-renderer");
      return Array.from(items).map(el => ({
        id: el.getAttribute("id"),
        author: el.querySelector("#author-name")?.textContent.trim(),
        message: el.querySelector("#message")?.textContent.trim(),
        timestamp: el.querySelector("#timestamp")?.textContent.trim(),
      }));
    });

    for (const msg of messages) {
      if (!seen.has(msg.id)) {
        seen.add(msg.id);

        if (seen.size > MAX_SEEN_SIZE) {
          const iterator = seen.values();
          seen.delete(iterator.next().value);
        }

        addMessage({
          platform: "YOUTUBE",
          channel: name,
          message: msg.message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }
}

module.exports = listenToYoutubeChat;
