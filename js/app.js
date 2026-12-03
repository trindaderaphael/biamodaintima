(function () {
  "use strict";

  const STORAGE_KEY = "bia_catalogo_draft_v1";
  const config = window.STORE_CONFIG || {};

  function loadCatalogData() {
    let categorias = Array.isArray(window.CATEGORIAS) ? window.CATEGORIAS : [];
    let produtosList = Array.isArray(window.PRODUTOS) ? window.PRODUTOS : [];

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categorias) && parsed.categorias.length) {
          categorias = parsed.categorias;
        }
        if (Array.isArray(parsed.produtos)) {
          produtosList = parsed.produtos;
        }
      }
    } catch (_) {
      // Fallback silencioso para dados do arquivo js/produtos.js
    }

    return { categorias, produtos: produtosList };
  }

  const catalogData = loadCatalogData();
  let categorias = catalogData.categorias;
  let produtos = catalogData.produtos;

  async function syncCatalogFromApi() {
    if (window.location.protocol === "file:") return;
    try {
      const resp = await fetch("/api/catalogo", { cache: "no-store" });
      if (!resp.ok) return;
      const data = await resp.json();
      if (Array.isArray(data.categorias) && data.categorias.length) {
        categorias = data.categorias;
      }
      if (Array.isArray(data.produtos)) {
        produtos = data.produtos;
      }
      renderCategories();
      renderProducts();
    } catch (_) {
      // Se estiver sem backend (ex.: preview estático local), mantém os dados locais
    }
  }

  let activeCategory = "todos";
  let searchQuery = "";

  // -------------------------------------------------------------------------
  // 1. Aplica configurações dinâmicas de links e textos
  // -------------------------------------------------------------------------
  function applyStoreConfig() {
    const topBarText = document.getElementById("topBarText");
    if (topBarText && config.avisoTopo) topBarText.textContent = config.avisoTopo;

    const addressEl = document.getElementById("storeAddress");
    if (addressEl && config.endereco) addressEl.textContent = config.endereco;

    const hoursEl = document.getElementById("storeHours");
    if (hoursEl && config.horarioSemana && config.horarioSabado) {
      hoursEl.textContent = `${config.horarioSemana} • ${config.horarioSabado}`;
    }

    const yearEl = document.getElementById("currentYear");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    document.querySelectorAll('[data-link="shopee"]').forEach((el) => {
      if (config.shopeeUrl) el.href = config.shopeeUrl;
    });
    document.querySelectorAll('[data-link="whatsapp"]').forEach((el) => {
      if (config.whatsappUrl) el.href = config.whatsappUrl;
    });
    document.querySelectorAll('[data-link="instagram"]').forEach((el) => {
      if (config.instagramUrl) el.href = config.instagramUrl;
    });
    document.querySelectorAll('[data-link="maps"]').forEach((el) => {
      if (config.mapsUrl) el.href = config.mapsUrl;
    });
  }

  // -------------------------------------------------------------------------
  // 2. Scroll Reveal & Spotlight interativo nos cards
  // -------------------------------------------------------------------------
  function initScrollReveal() {
    const elements = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    elements.forEach((el) => observer.observe(el));
  }

  function bindCardSpotlight() {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;

    grid.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  }

  // -------------------------------------------------------------------------
  // 3. Rastreamento simples de cliques (preparado para GA4 / Meta Pixel)
  // -------------------------------------------------------------------------
  function trackEvent(eventName, payload) {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload || {});
    }
    if (typeof window.fbq === "function") {
      window.fbq("trackCustom", eventName, payload || {});
    }
  }

  document.addEventListener("click", (event) => {
    const tracked = event.target.closest("[data-track]");
    if (tracked) {
      trackEvent("cta_click", { label: tracked.dataset.track });
    }
  });

  // -------------------------------------------------------------------------
  // 4. Menu Mobile
  // -------------------------------------------------------------------------
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });
    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // -------------------------------------------------------------------------
  // 5. Catálogo & Filtros (Categorias dinâmicas de js/produtos.js ou Painel)
  // -------------------------------------------------------------------------
  const productsGrid = document.getElementById("productsGrid");
  const filterPillsWrap = document.getElementById("filterPills");
  const highlightsWrap = document.getElementById("categoryHighlights");
  const searchInput = document.getElementById("searchInput");
  const catalogCount = document.getElementById("catalogCount");

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCategoryLabel(catId, fallback) {
    const found = categorias.find((c) => c.id === catId);
    return found ? found.nome : (fallback || catId || "Moda Íntima");
  }

  function renderCategories() {
    if (highlightsWrap) {
      const items = [{ id: "todos", nome: "Todos", icone: "✦" }, ...categorias];
      highlightsWrap.innerHTML = items
        .map(
          (c) => `
            <button type="button" class="highlight-btn" data-category="${escapeHtml(c.id)}">
              <span class="highlight-btn__ring"><span class="highlight-btn__inner">${escapeHtml(c.icone || "✦")}</span></span>
              <span class="highlight-btn__label">${escapeHtml(c.nome)}</span>
            </button>
          `
        )
        .join("");
    }

    if (filterPillsWrap) {
      const items = [{ id: "todos", nome: "Todos" }, ...categorias];
      filterPillsWrap.innerHTML = items
        .map(
          (c) => `
            <button type="button" class="filter-pill ${c.id === activeCategory ? "is-active" : ""}" data-category="${escapeHtml(c.id)}">
              ${escapeHtml(c.nome)}
            </button>
          `
        )
        .join("");
    }
  }

  function getProductShopeeUrl(produto) {
    return produto.shopeeUrl && produto.shopeeUrl.trim()
      ? produto.shopeeUrl
      : config.shopeeUrl;
  }

  function renderProducts() {
    if (!productsGrid) return;

    const query = searchQuery.trim().toLowerCase();
    const filtered = produtos.filter((p) => {
      const catLabel = getCategoryLabel(p.categoria, p.categoriaLabel);
      const matchCategory = activeCategory === "todos" || p.categoria === activeCategory;
      const matchQuery =
        !query ||
        (p.nome || "").toLowerCase().includes(query) ||
        catLabel.toLowerCase().includes(query) ||
        (p.descricao || "").toLowerCase().includes(query) ||
        (p.badge && p.badge.toLowerCase().includes(query));
      return matchCategory && matchQuery;
    });

    if (catalogCount) {
      const total = filtered.length;
      catalogCount.textContent = `${total} ${total === 1 ? "peça" : "peças"}`;
    }

    if (!filtered.length) {
      productsGrid.innerHTML = `
        <div class="empty-state">
          <p style="margin-bottom: 14px;">Nenhuma peça encontrada com esse filtro.</p>
          <button type="button" class="btn btn--gold btn--sm" id="resetFilterBtn">Mostrar todas as peças</button>
        </div>
      `;
      const resetBtn = document.getElementById("resetFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          setCategory("todos", false);
          if (searchInput) searchInput.value = "";
          searchQuery = "";
          renderProducts();
        });
      }
      return;
    }

    productsGrid.innerHTML = filtered
      .map((p) => {
        const shopeeOn = p.shopeeAtivo !== false;
        const shopeeHref = getProductShopeeUrl(p);
        const catLabel = getCategoryLabel(p.categoria, p.categoriaLabel);
        const swatchesHtml = (p.cores || [])
          .slice(0, 5)
          .map(
            (c) =>
              `<span class="swatch" title="${escapeHtml(c.nome)}" style="background-color: ${escapeHtml(c.hex)};"></span>`
          )
          .join("");

        const sizesText = (p.tamanhos || []).join(" • ");

        const waIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.48 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.95L0 24l6.31-1.65a11.87 11.87 0 0 0 5.75 1.47h.01c6.58 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"/></svg>`;

        const actionsHtml = shopeeOn
          ? `
              <a class="btn btn--shopee" href="${escapeHtml(shopeeHref)}" target="_blank" rel="noopener noreferrer" data-track="product_shopee_${escapeHtml(p.id)}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                Shopee
              </a>
              <a class="product-card__wa-btn" href="${escapeHtml(config.whatsappUrl)}" target="_blank" rel="noopener noreferrer" title="Tirar dúvida no WhatsApp" aria-label="Tirar dúvida no WhatsApp sobre ${escapeHtml(p.nome)}" data-track="product_wa_${escapeHtml(p.id)}">
                ${waIconSvg}
              </a>
            `
          : `
              <a class="btn btn--whatsapp" style="flex:1;padding:9px 10px;font-size:0.79rem;" href="${escapeHtml(config.whatsappUrl)}" target="_blank" rel="noopener noreferrer" data-track="product_wa_${escapeHtml(p.id)}">
                ${waIconSvg}
                WhatsApp
              </a>
            `;

        return `
          <article class="product-card" data-product-id="${escapeHtml(p.id)}">
            <div class="product-card__media" data-open-modal="${escapeHtml(p.id)}">
              <img src="${escapeHtml(p.imagem)}" alt="${escapeHtml(p.nome)}" loading="lazy">
              ${p.badge ? `<span class="product-card__badge">${escapeHtml(p.badge)}</span>` : ""}
              <button type="button" class="product-card__quickview" data-open-modal="${escapeHtml(p.id)}">Ver detalhes</button>
            </div>
            <div class="product-card__body">
              <span class="product-card__cat">${escapeHtml(catLabel)}</span>
              <h3 class="product-card__title" data-open-modal="${escapeHtml(p.id)}">${escapeHtml(p.nome)}</h3>
              <div class="product-card__meta">
                <div class="swatches" aria-label="Cores disponíveis">${swatchesHtml}</div>
                <span class="sizes-tag">${escapeHtml(sizesText)}</span>
              </div>
              <div class="product-card__price-row">
                <span class="product-card__price">${escapeHtml(p.preco)}</span>
                ${p.precoAntigo ? `<span class="product-card__old-price">${escapeHtml(p.precoAntigo)}</span>` : ""}
              </div>
              <p class="product-card__note">${escapeHtml(p.parcelamento || "")}</p>
              <div class="product-card__actions">
                ${actionsHtml}
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function setCategory(cat, scrollToCatalog) {
    activeCategory = cat;
    if (filterPillsWrap) {
      filterPillsWrap.querySelectorAll(".filter-pill").forEach((btn) =>
        btn.classList.toggle("is-active", btn.dataset.category === cat)
      );
    }
    if (highlightsWrap) {
      highlightsWrap.querySelectorAll(".highlight-btn").forEach((btn) =>
        btn.classList.toggle("is-active", btn.dataset.category === cat)
      );
    }
    renderProducts();

    if (scrollToCatalog) {
      const target = document.getElementById("catalogo");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  if (filterPillsWrap) {
    filterPillsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (btn) setCategory(btn.dataset.category, false);
    });
  }

  if (highlightsWrap) {
    highlightsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".highlight-btn");
      if (btn) setCategory(btn.dataset.category, true);
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }

  // -------------------------------------------------------------------------
  // 6. Modal de Detalhes do Produto
  // -------------------------------------------------------------------------
  const modal = document.getElementById("productModal");
  const modalImg = document.getElementById("modalImg");
  const modalCategory = document.getElementById("modalCategory");
  const modalTitle = document.getElementById("modalTitle");
  const modalPrice = document.getElementById("modalPrice");
  const modalOldPrice = document.getElementById("modalOldPrice");
  const modalDesc = document.getElementById("modalDesc");
  const modalSizes = document.getElementById("modalSizes");
  const modalColors = document.getElementById("modalColors");
  const modalHighlights = document.getElementById("modalHighlights");
  const modalShopeeBtn = document.getElementById("modalShopeeBtn");
  const modalWhatsappBtn = document.getElementById("modalWhatsappBtn");

  function openProductModal(productId) {
    const p = produtos.find((item) => item.id === productId);
    if (!p || !modal) return;

    modalImg.src = p.imagem;
    modalImg.alt = p.nome;
    modalCategory.textContent = getCategoryLabel(p.categoria, p.categoriaLabel);
    modalTitle.textContent = p.nome;
    modalPrice.textContent = p.preco;
    modalOldPrice.textContent = p.precoAntigo || "";
    modalDesc.textContent = p.descricao;

    modalSizes.innerHTML = (p.tamanhos || [])
      .map(
        (size, index) =>
          `<button type="button" class="size-chip ${index === 0 ? "is-selected" : ""}">${escapeHtml(size)}</button>`
      )
      .join("");

    modalSizes.querySelectorAll(".size-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        modalSizes.querySelectorAll(".size-chip").forEach((c) => c.classList.remove("is-selected"));
        chip.classList.add("is-selected");
      });
    });

    modalColors.innerHTML = (p.cores || [])
      .map(
        (c) =>
          `<span style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:var(--ink-secondary);margin-right:10px;margin-bottom:4px;">
            <span class="swatch" style="background-color:${escapeHtml(c.hex)};"></span>
            ${escapeHtml(c.nome)}
          </span>`
      )
      .join("");

    modalHighlights.innerHTML = (p.diferenciais || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    const shopeeOn = p.shopeeAtivo !== false;
    modalShopeeBtn.style.display = shopeeOn ? "inline-flex" : "none";
    modalShopeeBtn.href = getProductShopeeUrl(p);
    modalWhatsappBtn.href = config.whatsappUrl;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeProductModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (productsGrid) {
    productsGrid.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-modal]");
      if (trigger) {
        openProductModal(trigger.dataset.openModal);
      }
    });
  }

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeProductModal);
  });

  const modalSizeGuideBtn = document.getElementById("modalSizeGuideBtn");
  if (modalSizeGuideBtn) {
    modalSizeGuideBtn.addEventListener("click", () => {
      closeProductModal();
      const target = document.getElementById("medidas");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
      closeProductModal();
    }
  });

  // -------------------------------------------------------------------------
  // 7. Guia de Medidas + Calculadora Inteligente
  // -------------------------------------------------------------------------
  const sizeTables = {
    sutias: {
      headers: ["Tamanho", "Numeração", "Busto (cm)", "Tórax / Abaixo do Busto (cm)"],
      rows: [
        ["P", "40", "82 – 86", "68 – 72"],
        ["M", "42", "87 – 91", "73 – 77"],
        ["G", "44", "92 – 96", "78 – 82"],
        ["GG", "46", "97 – 102", "83 – 88"]
      ]
    },
    calcinhas: {
      headers: ["Tamanho", "Manequim", "Cintura (cm)", "Quadril (cm)"],
      rows: [
        ["P", "36 – 38", "64 – 70", "90 – 96"],
        ["M", "40", "71 – 77", "97 – 103"],
        ["G", "42 – 44", "78 – 85", "104 – 110"],
        ["GG", "46", "86 – 93", "111 – 118"]
      ]
    },
    plus: {
      headers: ["Tamanho", "Numeração", "Busto (cm)", "Quadril (cm)"],
      rows: [
        ["G1", "48", "103 – 109", "119 – 125"],
        ["G2", "50", "110 – 116", "126 – 132"],
        ["G3", "52", "117 – 123", "133 – 140"],
        ["G4", "54", "124 – 132", "141 – 148"]
      ]
    }
  };

  const sizeTableContainer = document.getElementById("sizeTableContainer");
  const sizeTabButtons = document.querySelectorAll(".size-tab");

  function renderSizeTable(key) {
    const data = sizeTables[key];
    if (!data || !sizeTableContainer) return;
    sizeTableContainer.innerHTML = `
      <table class="size-table">
        <thead>
          <tr>${data.headers.map((h) => `<th>${h}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${data.rows
            .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
            .join("")}
        </tbody>
      </table>
    `;
  }

  sizeTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeTabButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderSizeTable(btn.dataset.sizeTab);
    });
  });

  const sizeCalcForm = document.getElementById("sizeCalcForm");
  const calcResult = document.getElementById("calcResult");
  const calcBustoInput = document.getElementById("calcBusto");
  const calcBustoRange = document.getElementById("calcBustoRange");
  const calcQuadrilInput = document.getElementById("calcQuadril");
  const calcQuadrilRange = document.getElementById("calcQuadrilRange");

  function suggestBustSize(cm) {
    if (cm < 87) return "P (40)";
    if (cm < 92) return "M (42)";
    if (cm < 97) return "G (44)";
    if (cm < 103) return "GG (46)";
    if (cm < 110) return "Plus Size 48 (G1)";
    if (cm < 117) return "Plus Size 50 (G2)";
    if (cm < 124) return "Plus Size 52 (G3)";
    return "Plus Size 54 (G4)";
  }

  function suggestHipSize(cm) {
    if (cm < 97) return "P (36–38)";
    if (cm < 104) return "M (40)";
    if (cm < 111) return "G (42–44)";
    if (cm < 119) return "GG (46)";
    if (cm < 126) return "Plus Size 48 (G1)";
    if (cm < 133) return "Plus Size 50 (G2)";
    if (cm < 141) return "Plus Size 52 (G3)";
    return "Plus Size 54 (G4)";
  }

  function updateSizeCalculation() {
    if (!calcResult || !calcBustoInput || !calcQuadrilInput) return;
    const busto = parseFloat(calcBustoInput.value);
    const quadril = parseFloat(calcQuadrilInput.value);

    if (isNaN(busto) && isNaN(quadril)) {
      calcResult.innerHTML = "Digite ou deslize uma medida em centímetros.";
      calcResult.classList.add("is-visible");
      return;
    }

    const parts = [];
    if (!isNaN(busto)) parts.push(`Sutiã / Parte de cima: <strong>${suggestBustSize(busto)}</strong>`);
    if (!isNaN(quadril)) parts.push(`Calcinha / 2ª Pele: <strong>${suggestHipSize(quadril)}</strong>`);

    calcResult.innerHTML = `
      <div style="display:grid;gap:6px;">
        <span style="font-family:var(--font-tech);font-size:0.72rem;text-transform:uppercase;letter-spacing:0.12em;color:var(--gold-300);">✦ Sugestão em tempo real</span>
        ${parts.map((line) => `<div>${line}</div>`).join("")}
        <small style="color:var(--ink-secondary);margin-top:4px;">Em dúvida entre dois tamanhos? Chame no WhatsApp!</small>
      </div>
    `;
    calcResult.classList.add("is-visible");
  }

  if (calcBustoRange && calcBustoInput) {
    calcBustoRange.addEventListener("input", () => {
      calcBustoInput.value = calcBustoRange.value;
      updateSizeCalculation();
    });
    calcBustoInput.addEventListener("input", () => {
      if (calcBustoInput.value) calcBustoRange.value = calcBustoInput.value;
      updateSizeCalculation();
    });
  }

  if (calcQuadrilRange && calcQuadrilInput) {
    calcQuadrilRange.addEventListener("input", () => {
      calcQuadrilInput.value = calcQuadrilRange.value;
      updateSizeCalculation();
    });
    calcQuadrilInput.addEventListener("input", () => {
      if (calcQuadrilInput.value) calcQuadrilRange.value = calcQuadrilInput.value;
      updateSizeCalculation();
    });
  }

  if (sizeCalcForm) {
    sizeCalcForm.addEventListener("submit", (e) => {
      e.preventDefault();
      updateSizeCalculation();
    });
  }

  // Barra de progresso dourada no topo
  function initScrollProgress() {
    const bar = document.getElementById("scrollProgress");
    if (!bar) return;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0;
      bar.style.width = `${pct}%`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // -------------------------------------------------------------------------
  // 8. Navegação interna limpa (sem adicionar #secao na URL)
  // -------------------------------------------------------------------------
  function initCleanNavigation() {
    document.addEventListener("click", (e) => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;

      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;

      const targetId = hash.slice(1);
      if (targetId === "inicio") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    if (window.location.hash && window.history && typeof window.history.replaceState === "function") {
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_) {
        // Ignora caso o protocolo local restrinja replaceState
      }
    }
  }

  // Luz interativa suave no fundo futurista
  function initBackgroundSpotlight() {
    const spot = document.getElementById("bgSpotlight");
    if (!spot) return;
    window.addEventListener(
      "pointermove",
      (e) => {
        spot.style.setProperty("--bg-x", `${e.clientX}px`);
        spot.style.setProperty("--bg-y", `${e.clientY}px`);
      },
      { passive: true }
    );
  }

  // Inicialização
  applyStoreConfig();
  renderCategories();
  renderProducts();
  renderSizeTable("sutias");
  updateSizeCalculation();
  initScrollReveal();
  initScrollProgress();
  initBackgroundSpotlight();
  bindCardSpotlight();
  initCleanNavigation();
  syncCatalogFromApi();
})();
