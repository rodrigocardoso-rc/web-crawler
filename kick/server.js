const express = require('express');
const connectDB = require("../db");
const LiveInspector = require("./liveInspector");
const STATUS = require("../models/Status");
const config = require("../config");
const app = express();

const PORT = 3001;
let listStreams = [];

const LIVES = config.kick;

app.get('/onlineStreams', async (req, res) => {
	const lives = listStreams.filter(stream => stream.status === STATUS.ONLINE)
	res.send(lives);
});

app.get('/offlineStreams', async (req, res) => {
	const lives = listStreams
		.filter(stream => stream.status === STATUS.OFFLINE)
		.map(stream => (`${stream.name} - KICK`));
	res.send(lives);
});

app.listen(PORT, () => {
	console.log(`🚀 Server started - KICK`);
	start();
});

async function start() {
	try {
		await connectDB();

		console.log(`🎥 Iniciando KICK`);

		for (const { name, channel } of LIVES) {
			console.log(`🎥 Iniciando captura para ${name}`);
			listStreams.push(new LiveInspector({ name, channel }));
		}

		return true;
	} catch (error) {
		return false;
	}
}
