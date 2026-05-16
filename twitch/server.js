const express = require('express');
const connectDB = require("../db");
const config = require("../config");
const app = express();
const listener = require("./listener");

const PORT = 3002;

const LIVES = config.twitch;

app.listen(PORT, () => {
	console.log(`🚀 Server started - TWTICH`);
	start();
});

async function start() {
	try {
		await connectDB();

		console.log(`🎥 Iniciando TWITCH`);

		listener(LIVES);

		return true;
	} catch (error) {
		return false;
	}
}


