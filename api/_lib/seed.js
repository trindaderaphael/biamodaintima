/**
 * Dados iniciais usados automaticamente na primeira vez que o MongoDB estiver vazio.
 */
const DEFAULT_CATEGORIAS = [
  { id: "conjuntos", nome: "Conjuntos", icone: "♡", ordem: 0 },
  { id: "sutias", nome: "Sutiãs", icone: "✿", ordem: 1 },
  { id: "calcinhas", nome: "Calcinhas", icone: "✧", ordem: 2 },
  { id: "plus-size", nome: "Plus Size", icone: "★", ordem: 3 },
  { id: "segunda-pele", nome: "2ª Pele", icone: "◇", ordem: 4 },
  { id: "kids", nome: "Kids", icone: "☀", ordem: 5 }
];

const DEFAULT_PRODUTOS = [
  {
    id: "sutia-bojo-cores",
    nome: "Sutiã Liso com Bojo Conforto — Várias Cores",
    categoria: "sutias",
    categoriaLabel: "Sutiãs",
    badge: "Mais Vendido",
    preco: "R$ 29,90",
    precoAntigo: "R$ 39,90",
    parcelamento: "Frete grátis com cupom Shopee",
    cores: [
      { nome: "Lilás", hex: "#B993BA" },
      { nome: "Nude", hex: "#D6B098" },
      { nome: "Verde Militar", hex: "#5C6B50" },
      { nome: "Azul Marinho", hex: "#23304A" },
      { nome: "Vermelho", hex: "#C81E2B" }
    ],
    tamanhos: ["P", "M", "G", "GG"],
    descricao: "Sutiã estruturado em microfibra super macia com bojo anatômico que modela sem apertar. Ideal para o dia a dia, não marca sob a roupa.",
    diferenciais: [
      "Microfibra macia de alta durabilidade",
      "Alças reguláveis reforçadas",
      "Acabamento de fábrica com ótimo custo-benefício"
    ],
    imagem: "assets/img/prod-sutias.jpg",
    shopeeUrl: "",
    destaque: true,
    ordem: 0
  },
  {
    id: "calcinha-fio-sem-incomodo",
    nome: "Kit Calcinha Fio Conforto que Não Incomoda",
    categoria: "calcinhas",
    categoriaLabel: "Calcinhas",
    badge: "Não Incomoda",
    preco: "R$ 34,90",
    precoAntigo: "R$ 44,90",
    parcelamento: "Kit econômico direto da fábrica",
    cores: [
      { nome: "Preto", hex: "#1F1D20" },
      { nome: "Vinho", hex: "#8E162B" },
      { nome: "Nude Rosé", hex: "#D7A49A" },
      { nome: "Chocolate", hex: "#6B4235" }
    ],
    tamanhos: ["P", "M", "G", "GG"],
    descricao: "Modelagem pensada para não enrolar e não marcar na roupa. Toque suave com forro 100% algodão para conforto o dia inteiro.",
    diferenciais: [
      "Laterais confortáveis que não apertam",
      "Forro 100% algodão respirável",
      "Cores versáteis para o dia a dia"
    ],
    imagem: "assets/img/prod-calcinhas.jpg",
    shopeeUrl: "",
    destaque: true,
    ordem: 1
  },
  {
    id: "conjunto-renda-delicada",
    nome: "Conjunto Lingerie em Renda Floral Sofisticada",
    categoria: "conjuntos",
    categoriaLabel: "Conjuntos",
    badge: "Destaque",
    preco: "R$ 49,90",
    precoAntigo: "R$ 64,90",
    parcelamento: "Parcelamento sem juros na Shopee",
    cores: [
      { nome: "Preto", hex: "#1F1D20" },
      { nome: "Vinho", hex: "#7C1830" },
      { nome: "Rosa Claro", hex: "#EAB4C4" },
      { nome: "Branco", hex: "#F4F2EE" }
    ],
    tamanhos: ["P", "M", "G", "GG"],
    descricao: "Conjunto em renda macia com desenho floral delicado e excelente sustentação. Combina sensualidade e conforto para ocasiões especiais ou uso diário.",
    diferenciais: [
      "Renda antialérgica de toque suave",
      "Ótima sustentação e caimento impecável",
      "Embalagem 100% discreta no envio"
    ],
    imagem: "assets/img/prod-conjuntos.jpg",
    shopeeUrl: "",
    destaque: true,
    ordem: 2
  },
  {
    id: "bermuda-segunda-pele",
    nome: "Bermuda 2ª Pele Antiatrito / Modeladora",
    categoria: "segunda-pele",
    categoriaLabel: "2ª Pele",
    badge: "Essencial",
    preco: "R$ 27,90",
    precoAntigo: "R$ 35,90",
    parcelamento: "Ideal sob vestidos e saias",
    cores: [
      { nome: "Nude", hex: "#D9B398" },
      { nome: "Preto", hex: "#211F22" },
      { nome: "Cacau", hex: "#7D5442" }
    ],
    tamanhos: ["P", "M", "G", "GG", "G1"],
    descricao: "Bermuda segunda pele leve e respirável que evita o atrito entre as coxas e proporciona acabamento invisível sob vestidos, saias e calças.",
    diferenciais: [
      "Tecido leve que não esquenta",
      "Não marca e não enrola na perna",
      "Perfeita para usar o dia todo"
    ],
    imagem: "assets/img/prod-segundapele.jpg",
    shopeeUrl: "",
    destaque: true,
    ordem: 3
  },
  {
    id: "sutia-plus-size-reforcado",
    nome: "Sutiã Plus Size Base Reforçada e Alça Larga",
    categoria: "plus-size",
    categoriaLabel: "Plus Size",
    badge: "Plus Size",
    preco: "R$ 39,90",
    precoAntigo: "R$ 49,90",
    parcelamento: "Sustentação máxima com conforto",
    cores: [
      { nome: "Vermelho", hex: "#C81E2B" },
      { nome: "Preto", hex: "#1F1D20" },
      { nome: "Nude", hex: "#D6B098" },
      { nome: "Vinho", hex: "#7A1F38" }
    ],
    tamanhos: ["48", "50", "52", "54"],
    descricao: "Desenvolvido especialmente para máxima sustentação: laterais largas que acomodam com suavidade, base reforçada e alças largas que não machucam os ombros.",
    diferenciais: [
      "Alças largas acolchoadas",
      "Laterais duplas com excelente firmeza",
      "Fecho triplo reforçado nas costas"
    ],
    imagem: "assets/img/prod-sutias.jpg",
    shopeeUrl: "",
    destaque: true,
    ordem: 4
  },
  {
    id: "calcinha-boxer-microfibra",
    nome: "Kit Calcinha Boxer / Caleçon Conforto Diário",
    categoria: "calcinhas",
    categoriaLabel: "Calcinhas",
    badge: "Kit Fábrica",
    preco: "R$ 38,90",
    precoAntigo: "R$ 48,90",
    parcelamento: "Preço especial de fábrica",
    cores: [
      { nome: "Vermelho", hex: "#C81E2B" },
      { nome: "Preto", hex: "#1F1D20" },
      { nome: "Azul Royal", hex: "#2C4C9B" },
      { nome: "Bege", hex: "#C9AA8B" }
    ],
    tamanhos: ["P", "M", "G", "GG"],
    descricao: "Modelo boxer feminino com cobertura confortável e ajuste perfeito ao corpo. Muito procurado para dormir, treinar ou usar com vestidos.",
    diferenciais: [
      "Modelagem anatômica que não sobe",
      "Microfibra elástica de secagem rápida",
      "Forro 100% algodão"
    ],
    imagem: "assets/img/prod-calcinhas.jpg",
    shopeeUrl: "",
    destaque: false,
    ordem: 5
  },
  {
    id: "conjunto-plus-size-renda",
    nome: "Conjunto Plus Size Renda Premium Confort",
    categoria: "plus-size",
    categoriaLabel: "Plus Size",
    badge: "Lançamento",
    preco: "R$ 56,90",
    precoAntigo: "R$ 69,90",
    parcelamento: "Do 48 ao 54 com caimento perfeito",
    cores: [
      { nome: "Preto", hex: "#1F1D20" },
      { nome: "Vinho", hex: "#7C1830" },
      { nome: "Branco", hex: "#F4F2EE" }
    ],
    tamanhos: ["48", "50", "52", "54"],
    descricao: "Lingerie Plus Size que une beleza, renda delicada e estrutura reforçada para você se sentir linda e segura em qualquer momento.",
    diferenciais: [
      "Calcinha com cintura mais alta e confortável",
      "Sutiã com base firme e alças largas",
      "Renda macia que não pinica"
    ],
    imagem: "assets/img/prod-conjuntos.jpg",
    shopeeUrl: "",
    destaque: false,
    ordem: 6
  },
  {
    id: "linha-kids-familia",
    nome: "Linha Kids — Kit Calcinhas / Cuecas & Meias Divertidas",
    categoria: "kids",
    categoriaLabel: "Kids",
    badge: "Linha Família",
    preco: "R$ 24,90",
    precoAntigo: "R$ 32,90",
    parcelamento: "Algodão macio para os pequenos",
    cores: [
      { nome: "Colorido", hex: "#E55381" },
      { nome: "Estampado", hex: "#54A8E0" },
      { nome: "Pastel", hex: "#F5C451" }
    ],
    tamanhos: ["P (2-4)", "M (4-6)", "G (6-8)", "GG (8-10)"],
    descricao: "Peças infantis super confortáveis e divertidas em algodão macio, com elástico suave que não aperta. Moda íntima para você e toda a sua família!",
    diferenciais: [
      "Toque suave ideal para pele sensível",
      "Cores alegres e estampas encantadoras",
      "Excelente durabilidade nas lavagens"
    ],
    imagem: "assets/img/prod-kids.jpg",
    shopeeUrl: "",
    destaque: false,
    ordem: 7
  }
];

module.exports = { DEFAULT_CATEGORIAS, DEFAULT_PRODUTOS };
