const connectDB = require("../db");
const { Message } = require("../models/Messages");

async function removeDuplicates() {
  try {
    await connectDB();

    console.log("🔍 Buscando mensagens duplicadas...");

    // 1️⃣ Encontra duplicados agrupando pelo campo message
    const duplicates = await Message.aggregate([
      {
        $group: {
          _id: "$message",
          docs: { $push: { _id: "$_id", timestamp: "$timestamp" } },
          count: { $sum: 1 }
        }
      },
      {
        $match: { count: { $gt: 1 } }
      }
    ]);

    console.log(`📌 ${duplicates.length} mensagens duplicadas encontradas.`);


    let totalDeleted = 0;

    for (const group of duplicates) {
      const sorted = group.docs.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );

      const idsToDelete = sorted.slice(1).map(d => d._id);

      if (idsToDelete.length > 0) {
        const result = await Message.deleteMany({ _id: { $in: idsToDelete } });
        totalDeleted += result.deletedCount;
      }
    }

    console.log(`🗑️ Removidos ${totalDeleted} documentos duplicados.`);
    process.exit(0);

  } catch (error) {
    console.error("❌ Erro:", error);
    process.exit(1);
  }
}

removeDuplicates();
