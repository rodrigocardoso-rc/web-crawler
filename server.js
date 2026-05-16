const express = require('express');
const connectDB = require("./db");
const { getMessageCount, getMessageByNameCount, getMessageByNamePlatform } = require("./models/Messages");
const app = express();

const PORT = 3000; 

app.get('/amountMessages', async (req, res) => {
  const amount = await getMessageCount();
  res.send(amount);
});

app.get('/amountMessagesByName', async (req, res) => {
  const { name } = req.query;
  const amount = await getMessageByNameCount(name);
  res.send(amount);
});

app.get('/amountMessagesByPlatform', async (req, res) => {
  const { platform } = req.query;
  const amount = await getMessageByNamePlatform(platform);
  res.send(amount);
});

app.listen(PORT, () => {
  console.log(`🚀 Server started`);
  connectDB();
});

