const { addMessage } = require("../models/Messages");

async function listenToKickChat(name, page) {
	console.log(`🟩 Abrindo Kick: ${name}`);

	await page.waitForSelector("#video-player", { timeout: 600000 });
	await page.waitForSelector("#chatroom-messages", { timeout: 600000 });

	console.log(`🟩 Connected to Kick chat: ${name}`);

	await page.exposeFunction("deliverKickMessage", async (msg) => {
		await addMessage({
			platform: "KICK",
			channel: name,
			message: msg.message,
			author: msg.author,
			timestamp: new Date(),
		});
	});

	await page.evaluate(() => {
		const chatContainer = document.querySelector("#chatroom-messages");
		if (!chatContainer) return;

		// Mantém apenas o último texto pra cada ID
		const lastMessageById = new Map();

		const handleMessageElement = (el) => {
			const id = el.getAttribute("data-index");
			if (!id) return;

			const author =
				el.querySelector('button[title]')?.getAttribute("title")?.trim() ||
				"Unknown";

			const text =
				el.querySelector('span.font-normal, span[class*="font-normal"]')
					?.textContent?.trim() || "";

			if (!text) return;

			const lastText = lastMessageById.get(id);

			// Se for a mesma mensagem, ignore
			if (lastText === text) return;

			// Atualizou → nova mensagem
			lastMessageById.set(id, text);

			window.deliverKickMessage({
				id,
				author,
				message: text,
			});
		};

		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				// Elementos novos
				for (const node of mutation.addedNodes) {
					if (node instanceof HTMLElement && node.hasAttribute("data-index")) {
						handleMessageElement(node);
					}
				}

				// Alterações de texto em elementos reciclados
				if (mutation.type === "characterData") {
					const el = mutation.target.parentElement?.closest("[data-index]");
					if (el) handleMessageElement(el);
				}
			}
		});

		observer.observe(chatContainer, {
			childList: true,
			subtree: true,
			characterData: true,
		});
	});

	console.log("🟩 Kick listener handling recycled IDs (no memory leak)");
}

module.exports = listenToKickChat;
