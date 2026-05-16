require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { MongoClient } = require('mongodb');

const CLOUD_URI = process.env.MONGODB_URI;
const LOCAL_URI = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/local_db';

if (!CLOUD_URI) {
  console.error("❌ MONGODB_URI não definida no arquivo .env");
  process.exit(1);
}
const BATCH_SIZE = 5000;

async function sync() {
  const cloudClient = new MongoClient(CLOUD_URI, { tls: true, tlsAllowInvalidCertificates: true });
  const localClient = new MongoClient(LOCAL_URI);

  try {
    await cloudClient.connect();
    await localClient.connect();

    const cloudCollection = cloudClient.db('TCC').collection('messages');
    const localCollection = localClient.db('TCC').collection('messages');

    const cloudCount = await cloudCollection.countDocuments();
    const localCountBefore = await localCollection.countDocuments();

    console.log(`\nDocumentos na nuvem:  ${cloudCount.toLocaleString()}`);
    console.log(`Documentos no local: ${localCountBefore.toLocaleString()}`);

    console.log('\nCriando indice composto para deduplicacao (pode demorar na primeira vez)...');
    await localCollection.createIndex(
      { platform: 1, channel: 1, author: 1, message: 1, timestamp: 1 },
      { name: 'dedup_index' }
    );
    console.log('Indice criado.');

    console.log(`\nIniciando sincronizacao...\n`);

    const cursor = cloudCollection.find({}).batchSize(BATCH_SIZE);

    let processed = 0;
    let inserted = 0;
    let skipped = 0;
    let batch = [];
    const startTime = Date.now();

    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      const { _id, __v, ...fields } = doc;

      batch.push({
        updateOne: {
          filter: {
            platform: fields.platform,
            channel: fields.channel,
            author: fields.author,
            message: fields.message,
            timestamp: fields.timestamp,
          },
          update: { $setOnInsert: fields },
          upsert: true,
        },
      });

      if (batch.length >= BATCH_SIZE) {
        const result = await localCollection.bulkWrite(batch, { ordered: false });
        inserted += result.upsertedCount;
        skipped += result.matchedCount;
        processed += batch.length;
        batch = [];

        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        const percent = ((processed / cloudCount) * 100).toFixed(1);
        const rate = Math.round(processed / (elapsed || 1));
        console.log(
          `  ${processed.toLocaleString()} / ${cloudCount.toLocaleString()} (${percent}%) ` +
          `| +${inserted.toLocaleString()} novos | ${skipped.toLocaleString()} duplicados | ${rate} docs/s`
        );
      }
    }

    // Processar batch restante
    if (batch.length > 0) {
      const result = await localCollection.bulkWrite(batch, { ordered: false });
      inserted += result.upsertedCount;
      skipped += result.matchedCount;
      processed += batch.length;
    }

    const localCountAfter = await localCollection.countDocuments();
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

    console.log('\n--- Sincronizacao concluida ---');
    console.log(`Processados:       ${processed.toLocaleString()}`);
    console.log(`Novos inseridos:   ${inserted.toLocaleString()}`);
    console.log(`Duplicados pulados: ${skipped.toLocaleString()}`);
    console.log(`Local antes:       ${localCountBefore.toLocaleString()}`);
    console.log(`Local depois:      ${localCountAfter.toLocaleString()}`);
    console.log(`Tempo total:       ${elapsed}s`);
  } catch (err) {
    console.error('Erro durante sincronizacao:', err);
  } finally {
    await cloudClient.close();
    await localClient.close();
    console.log('Conexoes encerradas.');
  }
}

sync();
