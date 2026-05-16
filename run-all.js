require('dotenv').config();

const { spawn } = require("child_process");
const path = require("path");

function startService(folder) {
	const pathToServer = path.join(__dirname, folder, "server.js");

	const proc = spawn("node", [pathToServer], {
		cwd: path.join(__dirname),
		stdio: "inherit", // mostra logs no console
		shell: true
	});

	return proc;
}

console.log("🚀 Iniciando serviços...");

startService("kick");
startService("youtube");
startService("twitch");