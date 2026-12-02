# Guia Passo a Passo — MongoDB Atlas + Vercel (Grátis)

Siga estes 3 passos para colocar o site da **Bia Moda Íntima** no ar com banco de dados **MongoDB** em tempo real e acesso ao painel **`/admin`** pelo celular ou computador.

---

## Passo 1: Criar o banco gratuito no MongoDB Atlas

1. Acesse [mongodb.com/atlas](https://www.mongodb.com/atlas) e crie sua conta gratuita.
2. Clique em **Create** → escolha o plano **M0 Free** (gratuito para sempre) → escolha a região mais próxima (ex.: São Paulo `sa-east-1` se disponível, ou Virgínia `us-east-1`) → clique em **Create Deployment**.
3. Crie um **usuário e senha** do banco (ex.: usuário `biaadmin` e uma senha sem caracteres estranhos como `@` ou `/`). Guarde essa senha!
4. No menu lateral, clique em **Network Access** → **Add IP Address** → clique em **Allow Access From Anywhere** (`0.0.0.0/0`) → **Confirm**. *(Necessário para a Vercel conseguir conectar ao banco.)*
5. No menu lateral, volte em **Database** → clique em **Connect** → escolha **Drivers (Node.js)** → copie a string de conexão que parece com:
   ```
   mongodb+srv://biaadmin:SUA_SENHA@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   *(Substitua `<db_password>` pela senha criada no passo 3.)*

---

## Passo 2: Publicar o site gratuitamente na Vercel

1. Envie os arquivos deste projeto para o seu repositório `biamodaintima` no **GitHub** (`git add .`, `git commit -m "Integracao MongoDB e Painel Admin"`, `git push`).
2. Acesse [vercel.com](https://vercel.com) e faça login com sua conta do **GitHub**.
3. Clique em **Add New… → Project** e importe o repositório **`biamodaintima`**.
4. Antes de clicar em Deploy, abra a seção **Environment Variables** e adicione estas 2 variáveis:

| Name | Value |
|---|---|
| `MONGODB_URI` | Cole a string de conexão do MongoDB Atlas do Passo 1 |
| `ADMIN_PASSWORD` | Escolha uma senha forte para entrar no painel `/admin` |

*(Opcional: você também pode adicionar `MONGODB_DB` com valor `biamodaintima`.)*

5. Clique em **Deploy** e aguarde cerca de 1 minuto.

---

## Passo 3: Usar o site e o painel no dia a dia

- **Site das clientes:** `https://SEU-PROJETO.vercel.app` (coloque este link na bio do Instagram `@biamodaintimaa_` e no WhatsApp Business!).
- **Painel administrativo:** `https://SEU-PROJETO.vercel.app/admin`
  1. Ao abrir, informe a senha definida em `ADMIN_PASSWORD`.
  2. Na primeira abertura, o banco **já é preenchido automaticamente** com as categorias e peças iniciais da loja.
  3. A partir daí, qualquer categoria, produto ou foto adicionada pelo celular ou computador **entra no ar na mesma hora** para todas as clientes!
  4. **Dica de ouro:** abra `/admin` no navegador do celular (Chrome/Safari) e toque em **Adicionar à tela inicial** para ficar como um aplicativo.

---

## Dúvidas comuns

- **Posso trocar a senha do painel depois?**  
  Sim! Basta ir no projeto na Vercel → **Settings → Environment Variables**, editar `ADMIN_PASSWORD` e clicar em **Redeploy**.
- **Se eu abrir `index.html` ou `admin.html` direto no PC (sem Vercel), funciona?**  
  Sim! O site detecta automaticamente que está offline e funciona no **Modo Local**, sem quebrar nada.
