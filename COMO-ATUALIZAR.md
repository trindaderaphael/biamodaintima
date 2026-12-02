# Guia Rápido — Como Atualizar o Site da Bia Moda Íntima

Este site foi construído para ser **super simples de manter**, sem precisar instalar programas pesados nem pagar servidor.

---

## 1. Como trocar ou adicionar produtos (preços, fotos e links da Shopee)

Abra o arquivo **`js/produtos.js`**. Cada produto é um bloco como este:

```js
{
  id: "sutia-bojo-cores",
  nome: "Sutiã Liso com Bojo Conforto — Várias Cores",
  categoria: "sutias", // Opções: conjuntos, sutias, calcinhas, plus-size, segunda-pele, kids
  categoriaLabel: "Sutiãs",
  badge: "Mais Vendido",
  preco: "R$ 29,90",
  precoAntigo: "R$ 39,90",
  parcelamento: "Frete grátis com cupom Shopee",
  cores: [
    { nome: "Lilás", hex: "#B993BA" },
    { nome: "Vermelho", hex: "#C81E2B" }
  ],
  tamanhos: ["P", "M", "G", "GG"],
  descricao: "Descrição curta da peça...",
  diferenciais: [
    "Microfibra macia",
    "Alças reguláveis"
  ],
  imagem: "assets/img/prod-sutias.jpg",
  shopeeUrl: "https://s.shopee.com.br/LINK-DO-ANUNCIO-AQUI"
}
```

### Dicas importantes para vender mais na Shopee:
- **Link direto de cada anúncio (`shopeeUrl`):** sempre que puder, cole o link direto daquela peça na Shopee. Se deixar `""` (vazio), o botão abre a página inicial da loja na Shopee automaticamente.
- **Fotos reais da loja:** salve as fotos tiradas no celular dentro da pasta `assets/img/` (por exemplo `assets/img/conjunto-vinho.jpg`) e atualize o campo `imagem`.
- **Peças em destaque primeiro:** a ordem no arquivo `js/produtos.js` é a ordem em que aparecem na vitrine. Coloque os kits e peças com melhor margem no topo!

---

## 2. Como alterar barra de cupom, WhatsApp, horário ou endereço

Abra o arquivo **`js/config.js`** e edite os textos:
- `avisoTopo`: frase da barra roxa no topo (ex.: `"🔥 Cupom de 10% OFF na Shopee só esta semana!"`)
- `shopeeUrl`: link principal da loja na Shopee
- `whatsappUrl`: link do WhatsApp
- `endereco`, `horarioSemana`, `horarioSabado`: informações da loja física em Goianira-GO

---

## 3. Como publicar o site de graça no GitHub Pages (em 2 minutos)

1. Envie os arquivos deste projeto (`git add .`, `git commit -m "Site Bia Moda Intima"`, `git push`) para o repositório no GitHub.
2. No GitHub, abra o repositório **`biamodaintima`** e vá em **Settings** → **Pages**.
3. Em **Build and deployment** → **Branch**, escolha **`main`** e pasta **`/ (root)`**, depois clique em **Save**.
4. Em cerca de 1 minuto o site estará no ar gratuitamente em `https://SEU-USUARIO.github.io/biamodaintima/`.
5. Coloque esse link na **bio do Instagram (`@biamodaintimaa_`)** e no **perfil do WhatsApp Business**!

---

## 4. Próximos passos para escalar ainda mais as vendas

- **Coloque as fotos reais** das peças mais vendidas da loja em `assets/img/`.
- **Ative o Cupom de Seguidor na Shopee** (Central do Vendedor → Central de Marketing → Prêmio de Seguidor) para converter quem chega pelo site.
- **Crie kits** (ex.: Kit 3 ou 5 Calcinhas, Kit 2 Sutiãs) — quem chega do Instagram/site converte muito melhor em kits com frete grátis na Shopee.
- **Use a seção de Atacado** nos Stories do Instagram direcionando para `seu-site/#atacado`.
