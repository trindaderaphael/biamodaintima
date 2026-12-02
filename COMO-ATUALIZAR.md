# Guia Rápido — Como Atualizar o Site da Bia Moda Íntima

## 1. Usando o Painel Visual (`admin.html`) — Jeito Mais Fácil!

Abra o arquivo **`admin.html`** direto no navegador (Brave, Chrome ou Edge):

1. **Aba Categorias:** crie, renomeie, troque o ícone, reordene ou exclua categorias da loja (ex.: *Conjuntos, Sutiãs, Calcinhas, Plus Size, 2ª Pele, Kids, Pijamas*).
2. **Aba Produtos:** clique ou arraste a **foto da peça** (o painel otimiza o tamanho automaticamente para carregar rápido no celular), escolha a categoria, preço, cores, tamanhos e cole o link direto da Shopee.
3. **Ver na hora:** clique em **"Ver Vitrine ↗"** para conferir tudo funcionando imediatamente no `index.html`.
4. **Publicar para todos os clientes:**
   - Clique em **"Salvar em js/produtos.js"** no topo do painel e selecione o arquivo `js/produtos.js` dentro da pasta do projeto (ou clique em **"Baixar produtos.js"** e substitua o arquivo na pasta `js/`).
   - Envie a atualização para o GitHub (`git add .`, `git commit -m "Atualiza catalogo"`, `git push`).

---

## 2. Como alterar barra de cupom, WhatsApp, horário ou endereço

Abra o arquivo **`js/config.js`** e edite:
- `avisoTopo`: frase da barra promocional no topo
- `shopeeUrl`: link principal da loja na Shopee
- `whatsappUrl`: link do WhatsApp
- `endereco`, `horarioSemana`, `horarioSabado`: informações da loja física em Goianira-GO

---

## 3. Como publicar o site de graça no GitHub Pages

1. Envie os arquivos deste projeto para o repositório no GitHub.
2. No GitHub, abra o repositório **`biamodaintima`** → **Settings** → **Pages**.
3. Em **Build and deployment** → **Branch**, escolha **`main`** e pasta **`/ (root)`**, depois clique em **Save**.
4. Em ~1 minuto o site estará no ar em `https://SEU-USUARIO.github.io/biamodaintima/`.
5. Coloque esse link na **bio do Instagram (`@biamodaintimaa_`)** e no **perfil do WhatsApp Business**!
