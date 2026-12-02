const { ensureSeeded, stripMongoId } = require("./_lib/db");
const { requireAuth, parseBody } = require("./_lib/auth");

function slugify(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!requireAuth(req, res)) return;

  try {
    const { categorias, produtos } = await ensureSeeded();

    // Criar nova categoria
    if (req.method === "POST") {
      const body = parseBody(req);
      const nome = String(body.nome || "").trim();
      const icone = String(body.icone || "✦").trim().slice(0, 4) || "✦";
      if (!nome) return res.status(400).json({ error: "Informe o nome da categoria." });

      const id = slugify(body.id || nome) || `cat-${Date.now().toString(36)}`;
      const exists = await categorias.findOne({ id });
      if (exists) {
        return res.status(409).json({ error: "Já existe uma categoria com esse nome." });
      }

      const last = await categorias.find({}).sort({ ordem: -1 }).limit(1).toArray();
      const nextOrdem = last.length && typeof last[0].ordem === "number" ? last[0].ordem + 1 : 0;

      const doc = { id, nome, icone, ordem: nextOrdem };
      await categorias.insertOne(doc);
      return res.status(201).json({ ok: true, categoria: stripMongoId(doc) });
    }

    // Atualizar categoria ou reordenar
    if (req.method === "PUT") {
      const body = parseBody(req);

      if (body.action === "reorder" && Array.isArray(body.ids)) {
        const ops = body.ids.map((id, idx) => ({
          updateOne: {
            filter: { id: String(id) },
            update: { $set: { ordem: idx } }
          }
        }));
        if (ops.length) await categorias.bulkWrite(ops);
        return res.status(200).json({ ok: true });
      }

      const id = String(body.id || "").trim();
      const nome = String(body.nome || "").trim();
      const icone = String(body.icone || "✦").trim().slice(0, 4) || "✦";
      if (!id || !nome) {
        return res.status(400).json({ error: "ID e nome da categoria são obrigatórios." });
      }

      const updateRes = await categorias.updateOne({ id }, { $set: { nome, icone } });
      if (updateRes.matchedCount === 0) {
        return res.status(404).json({ error: "Categoria não encontrada." });
      }

      await produtos.updateMany({ categoria: id }, { $set: { categoriaLabel: nome } });
      return res.status(200).json({ ok: true, categoria: { id, nome, icone } });
    }

    // Excluir categoria e realocar produtos vinculados
    if (req.method === "DELETE") {
      const id = String((req.query && req.query.id) || parseBody(req).id || "").trim();
      if (!id) return res.status(400).json({ error: "ID da categoria é obrigatório." });

      const allCats = await categorias.find({}).sort({ ordem: 1 }).toArray();
      if (allCats.length <= 1) {
        return res.status(400).json({ error: "Mantenha pelo menos 1 categoria na loja." });
      }

      const fallback = allCats.find((c) => c.id !== id);
      await categorias.deleteOne({ id });

      if (fallback) {
        await produtos.updateMany(
          { categoria: id },
          { $set: { categoria: fallback.id, categoriaLabel: fallback.nome } }
        );
      }

      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "POST, PUT, DELETE");
    return res.status(405).json({ error: "Método não permitido." });
  } catch (err) {
    console.error(`[${req.method} /api/categorias]`, err);
    return res.status(500).json({ error: "Erro ao salvar categoria no MongoDB.", details: err.message });
  }
};
