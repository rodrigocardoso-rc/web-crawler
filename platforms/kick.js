const { addMessage } = require("../models/Messages");

async function listenToKickChat(name, page, isRunning) {
  console.log(`🟩 Abrindo Kick: ${name}`);

  await page.waitForSelector("#video-player", { timeout: 60000 });
  await page.waitForSelector("#chatroom-messages", { timeout: 60000 });

  console.log(`🟩 Connected to Kick chat: ${name}`);

  // Função exposta para o browser chamar quando chegar nova mensagem
  await page.exposeFunction("deliverKickMessage", async (msg) => {
    await addMessage({
      platform: "KICK",
      channel: name,
      message: msg.message,
      author: msg.author,
      timestamp: new Date(),
    });
  });

  // Executa script no browser para monitorar novas mensagens
  await page.evaluate(() => {
    const chatContainer = document.querySelector("#chatroom-messages");
    if (!chatContainer) return;

    const seenIds = new Set();

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;

          const id = node.getAttribute("data-index");
          if (!id || seenIds.has(id)) continue;

          const author =
            node.querySelector('button[title]')?.getAttribute("title")?.trim() ||
            "Unknown";

          const message =
            node.querySelector('span.font-normal, span[class*="font-normal"]')
              ?.textContent?.trim() || "";

          if (message) {
            seenIds.add(id);

            // Envia para o Node
            window.deliverKickMessage({
              id,
              author,
              message,
            });
          }
        }
      }
    });

    observer.observe(chatContainer, { childList: true, subtree: true });
  });
}

module.exports = listenToKickChat;
