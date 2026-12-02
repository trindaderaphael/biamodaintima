const {
  verifyPassword,
  isAuthenticated,
  buildSessionCookie,
  buildClearCookie,
  isProductionRequest,
  parseBody
} = require("./_lib/auth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({
      authenticated: isAuthenticated(req),
      configured: Boolean(process.env.MONGODB_URI && process.env.ADMIN_PASSWORD)
    });
  }

  if (req.method === "POST") {
    try {
      const { password } = parseBody(req);
      if (!password) {
        return res.status(400).json({ error: "Informe a senha de acesso." });
      }

      if (!verifyPassword(password)) {
        return res.status(401).json({ error: "Senha incorreta. Tente novamente." });
      }

      res.setHeader("Set-Cookie", buildSessionCookie(isProductionRequest(req)));
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: err.message || "Erro interno ao autenticar." });
    }
  }

  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", buildClearCookie(isProductionRequest(req)));
    return res.status(200).json({ ok: true });
  }

  res.setHeader("Allow", "GET, POST, DELETE");
  return res.status(405).json({ error: "Método não permitido." });
};
