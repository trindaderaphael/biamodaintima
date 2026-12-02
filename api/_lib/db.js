const { MongoClient } = require("mongodb");
const { DEFAULT_CATEGORIAS, DEFAULT_PRODUTOS } = require("./seed");

const DB_NAME = process.env.MONGODB_DB || "biamodaintima";

async function getClient() {
  const uri = String(process.env.MONGODB_URI || "").trim();
  if (!uri) {
    throw new Error("Variável de ambiente MONGODB_URI não configurada.");
  }
  if (/\/\/[^/]*<[^>]+>@/.test(uri)) {
    throw new Error("Remova os sinais < e > em volta da senha na MONGODB_URI na Vercel.");
  }

  if (!globalThis._biaMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000
    });
    globalThis._biaMongoClientPromise = client.connect().catch((err) => {
      globalThis._biaMongoClientPromise = null;
      throw err;
    });
  }

  return globalThis._biaMongoClientPromise;
}

async function getCollections() {
  const client = await getClient();
  const db = client.db(DB_NAME);
  return {
    db,
    categorias: db.collection("categorias"),
    produtos: db.collection("produtos")
  };
}

/**
 * Remove documentos duplicados com o mesmo campo `id` (mantendo o primeiro)
 * e garante índice único em `id` para impedir duplicações futuras.
 */
async function deduplicateAndIndex(collection) {
  const docs = await collection.find({}, { projection: { _id: 1, id: 1 } }).sort({ ordem: 1, _id: 1 }).toArray();
  const seen = new Set();
  const duplicateObjectIds = [];

  for (const doc of docs) {
    if (!doc.id) continue;
    if (seen.has(doc.id)) {
      duplicateObjectIds.push(doc._id);
    } else {
      seen.add(doc.id);
    }
  }

  if (duplicateObjectIds.length > 0) {
    await collection.deleteMany({ _id: { $in: duplicateObjectIds } });
  }

  await collection.createIndex({ id: 1 }, { unique: true }).catch(() => {});
}

/**
 * Popula o banco de forma idempotente (sem risco de duplicar em requisições simultâneas)
 * e limpa automaticamente eventuais duplicatas já criadas.
 */
async function ensureSeeded() {
  const { categorias, produtos } = await getCollections();

  if (!globalThis._biaDbInitialized) {
    await Promise.all([
      deduplicateAndIndex(categorias),
      deduplicateAndIndex(produtos)
    ]);

    const [catCount, prodCount] = await Promise.all([
      categorias.estimatedDocumentCount(),
      produtos.estimatedDocumentCount()
    ]);

    if (catCount === 0) {
      await categorias.bulkWrite(
        DEFAULT_CATEGORIAS.map((doc) => ({
          updateOne: {
            filter: { id: doc.id },
            update: { $setOnInsert: doc },
            upsert: true
          }
        })),
        { ordered: false }
      );
    }

    if (catCount === 0 && prodCount === 0) {
      await produtos.bulkWrite(
        DEFAULT_PRODUTOS.map((doc) => ({
          updateOne: {
            filter: { id: doc.id },
            update: { $setOnInsert: doc },
            upsert: true
          }
        })),
        { ordered: false }
      );
    }

    globalThis._biaDbInitialized = true;
  }

  return { categorias, produtos };
}

function stripMongoId(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

module.exports = {
  getCollections,
  ensureSeeded,
  stripMongoId
};
