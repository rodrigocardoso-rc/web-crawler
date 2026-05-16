const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  platform: String,
  channel: String,
  message: String,
  author: String,
  timestamp: Date,
});

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);

async function addMessage(newMessage) {
  console.log({ newMessage });
  await Message.create(newMessage);
}

async function getMessageCount() {
  try {
    const count = await Message.countDocuments();
    return count;
  } catch (error) {
    console.error("Erro ao contar mensagens:", error);
    return 0;
  }
}

async function getMessageByNameCount(name) {
  try {
    const count = await Message.countDocuments({ channel: name });
    return count;
  } catch (error) {
    console.error("Erro ao contar mensagens:", error);
    return 0;
  }
}

async function getMessageByNamePlatform(platform) {
  try {
    const count = await Message.countDocuments({ platform });
    return count;
  } catch (error) {
    console.error("Erro ao contar mensagens:", error);
    return 0;
  }
}

module.exports = { addMessage, getMessageCount, getMessageByNameCount, getMessageByNamePlatform, Message };
