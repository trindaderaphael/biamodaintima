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
 * Popula o banco automaticamente na primeira vez se ambas as coleções estiverem vazias.
 */
async function ensureSeeded() {
  const { categorias, produtos } = await getCollections();
  const [catCount, prodCount] = await Promise.all([
    categorias.estimatedDocumentCount(),
    produtos.estimatedDocumentCount()
  ]);

  if (catCount === 0 && prodCount === 0) {
    await categorias.insertMany(DEFAULT_CATEGORIAS);
    await produtos.insertMany(DEFAULT_PRODUTOS);
  } else if (catCount === 0) {
    await categorias.insertMany(DEFAULT_CATEGORIAS);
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
