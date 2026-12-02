const { ensureSeeded, stripMongoId } = require("./_lib/db");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const { categorias, produtos } = await ensureSeeded();

    const [catDocs, prodDocs] = await Promise.all([
      categorias.find({}).sort({ ordem: 1, _id: 1 }).toArray(),
      produtos.find({}).sort({ ordem: 1, _id: 1 }).toArray()
    ]);

    return res.status(200).json({
      source: "mongodb",
      categorias: catDocs.map(stripMongoId),
      produtos: prodDocs.map(stripMongoId)
    });
  } catch (err) {
    console.error("[GET /api/catalogo]", err);
    return res.status(500).json({
      error: "Não foi possível carregar o catálogo do MongoDB.",
      details: err.message
    });
  }
};
