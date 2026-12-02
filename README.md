# Bia Moda Íntima — Vitrine Online & Painel com MongoDB

Site vitrine oficial da **Bia Moda Íntima** (`@biamodaintimaa_`), loja de fábrica em Goianira-GO (Varejo na Shopee e Atacado no WhatsApp), com painel administrativo (`/admin`) integrado ao **MongoDB Atlas** via **Vercel Serverless Functions**.

## Estrutura do Projeto

- `index.html` — Vitrine pública da loja (carrega categorias e produtos em tempo real de `/api/catalogo`, com fallback local)
- `admin.html` (acessível em `/admin`) — Painel administrativo protegido por login para adicionar, editar, reordenar e excluir categorias, produtos e fotos
- `api/auth.js` — Login seguro com cookie `HttpOnly` assinado via HMAC-SHA256
- `api/catalogo.js` — Endpoint público (`GET`) que entrega categorias e produtos do MongoDB
- `api/produtos.js` e `api/categorias.js` — Endpoints protegidos (`POST`, `PUT`, `DELETE`) para gerenciamento em tempo real
- `api/_lib/` — Conexão reutilizável com MongoDB Atlas (`db.js`), autenticação (`auth.js`) e seed inicial (`seed.js`)
- `vercel.json` e `package.json` — Configuração de deploy na Vercel com rota limpa `/admin`
- `GUIA-MONGODB-VERCEL.md` — Passo a passo completo para ativar MongoDB Atlas + Vercel de graça
