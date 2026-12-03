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

function sanitizeProduct(body, existingId) {
  const nome = String(body.nome || "").trim();
  const categoria = String(body.categoria || "").trim();
  const preco = String(body.preco || "").trim();
  const imagem = String(body.imagem || "").trim();

  if (!nome || !categoria || !preco || !imagem) {
    return { error: "Campos obrigatórios: nome, categoria, preço e foto." };
  }

  const cores = Array.isArray(body.cores)
    ? body.cores
        .filter((c) => c && c.nome)
        .map((c) => ({
          nome: String(c.nome).trim(),
          hex: String(c.hex || "#C8A265").trim()
        }))
    : [];

  const tamanhos = Array.isArray(body.tamanhos)
    ? body.tamanhos.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const diferenciais = Array.isArray(body.diferenciais)
    ? body.diferenciais.map((d) => String(d).trim()).filter(Boolean)
    : [];

  return {
    data: {
      id: existingId || String(body.id || `${slugify(nome) || "produto"}-${Date.now().toString(36)}`).trim(),
      nome,
      categoria,
      categoriaLabel: String(body.categoriaLabel || categoria).trim(),
      badge: String(body.badge || "").trim(),
      preco,
      precoAntigo: String(body.precoAntigo || "").trim(),
      parcelamento: String(body.parcelamento || "Frete grátis com cupom Shopee").trim(),
      cores: cores.length ? cores : [{ nome: "Variadas", hex: "#C8A265" }],
      tamanhos: tamanhos.length ? tamanhos : ["P", "M", "G", "GG"],
      descricao: String(body.descricao || "Peça de fabricação própria com acabamento confortável e envio discreto.").trim(),
      diferenciais: diferenciais.length ? diferenciais : ["Acabamento de fábrica", "Embalagem 100% discreta"],
      imagem,
      shopeeUrl: String(body.shopeeUrl || "").trim(),
      shopeeAtivo: body.shopeeAtivo !== false,
      destaque: Boolean(body.destaque !== false)
    }
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!requireAuth(req, res)) return;

  try {
    const { produtos, categorias } = await ensureSeeded();

    // Criar novo produto (entra no topo da vitrine)
    if (req.method === "POST") {
      const body = parseBody(req);
      const result = sanitizeProduct(body);
      if (result.error) return res.status(400).json({ error: result.error });

      const catDoc = await categorias.findOne({ id: result.data.categoria });
      if (catDoc) result.data.categoriaLabel = catDoc.nome;

      const first = await produtos.find({}).sort({ ordem: 1 }).limit(1).toArray();
      const minOrdem = first.length && typeof first[0].ordem === "number" ? first[0].ordem : 0;

      const docToInsert = {
        ...result.data,
        ordem: minOrdem - 1,
        updatedAt: new Date().toISOString()
      };

      await produtos.insertOne(docToInsert);
      return res.status(201).json({ ok: true, produto: stripMongoId(docToInsert) });
    }

    // Atualizar produto existente ou reordenar vitrine
    if (req.method === "PUT") {
      const body = parseBody(req);

      if (body.action === "reorder" && Array.isArray(body.ids)) {
        const ops = body.ids.map((id, idx) => ({
          updateOne: {
            filter: { id: String(id) },
            update: { $set: { ordem: idx } }
          }
        }));
        if (ops.length) await produtos.bulkWrite(ops);
        return res.status(200).json({ ok: true });
      }

      if (body.action === "toggleShopee" && body.id) {
        const toggleId = String(body.id).trim();
        const shopeeAtivo = Boolean(body.shopeeAtivo);
        const toggleRes = await produtos.updateOne(
          { id: toggleId },
          { $set: { shopeeAtivo, updatedAt: new Date().toISOString() } }
        );
        if (toggleRes.matchedCount === 0) {
          return res.status(404).json({ error: "Produto não encontrado." });
        }
        return res.status(200).json({ ok: true, id: toggleId, shopeeAtivo });
      }

      const id = String(body.id || "").trim();
      if (!id) return res.status(400).json({ error: "ID do produto é obrigatório." });

      const result = sanitizeProduct(body, id);
      if (result.error) return res.status(400).json({ error: result.error });

      const catDoc = await categorias.findOne({ id: result.data.categoria });
      if (catDoc) result.data.categoriaLabel = catDoc.nome;

      const updateRes = await produtos.updateOne(
        { id },
        { $set: { ...result.data, updatedAt: new Date().toISOString() } }
      );

      if (updateRes.matchedCount === 0) {
        return res.status(404).json({ error: "Produto não encontrado." });
      }

      return res.status(200).json({ ok: true, produto: result.data });
    }

    // Excluir produto
    if (req.method === "DELETE") {
      const id = String((req.query && req.query.id) || parseBody(req).id || "").trim();
      if (!id) return res.status(400).json({ error: "ID do produto é obrigatório." });

      await produtos.deleteOne({ id });
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "POST, PUT, DELETE");
    return res.status(405).json({ error: "Método não permitido." });
  } catch (err) {
    console.error(`[${req.method} /api/produtos]`, err);
    return res.status(500).json({ error: "Erro ao salvar produto no MongoDB.", details: err.message });
  }
};
