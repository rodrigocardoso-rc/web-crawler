const express = require('express');
const connectDB = require("../db");
const puppeteer = require("puppeteer");
const LiveInspector = require("./liveInspector");
const STATUS = require("../models/Status");
const config = require("../config");

const app = express();
const PORT = 3003;
let listStreams = [];
let browser = null;

const LIVES = config.youtube;

app.get('/onlineStreams', async (req, res) => {
	const lives = listStreams.filter(stream => stream.status === STATUS.ONLINE)
	res.send(lives);
});

app.get('/offlineStreams', async (req, res) => {
	const lives = listStreams
		.filter(stream => stream.status === STATUS.OFFLINE)
		.map(stream => (`${stream.name}`));
	res.send(lives);
});


app.listen(PORT, () => {
	console.log(`🚀 Server started`);
	start()
});

async function start() {
	try {
		await connectDB();

		browser = await puppeteer.launch({
			headless: false,
			args: ["--no-sandbox", "--disable-setuid-sandbox", "--mute-audio"],
		});

		console.log(`🎥 Iniciando YOUTUBE`);

		for (const { name, channel } of LIVES) {
			console.log(`🎥 Iniciando captura para ${name}`);
			listStreams.push(new LiveInspector({ name, channel }, browser));
		}

		return true;
	} catch (error) {
		return false;
	}
}
