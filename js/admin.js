(function () {
  "use strict";

  const STORAGE_KEY = "bia_catalogo_draft_v1";

  const COLOR_PRESETS = [
    { nome: "Preto", hex: "#1F1D20" },
    { nome: "Vermelho", hex: "#C81E2B" },
    { nome: "Vinho", hex: "#7C1830" },
    { nome: "Nude", hex: "#D6B098" },
    { nome: "Lilás", hex: "#B993BA" },
    { nome: "Rosa Claro", hex: "#EAB4C4" },
    { nome: "Branco", hex: "#F4F2EE" },
    { nome: "Chocolate", hex: "#6B4235" },
    { nome: "Verde Militar", hex: "#5C6B50" },
    { nome: "Azul Marinho", hex: "#23304A" }
  ];

  // Estado principal
  let apiMode = false; // true = MongoDB Atlas via /api/* | false = Modo Local (offline)
  let categorias = [];
  let produtos = [];
  let editingProductId = null;
  let editingCategoryOriginalId = null;
  let selectedSizes = ["P", "M", "G", "GG"];
  let selectedColors = [];
  let currentImageValue = "";

  // Elementos DOM gerais
  const saveStatusBadge = document.getElementById("saveStatusTag");
  const saveStatusText = document.getElementById("saveStatusText");
  const saveDirectBtn = document.getElementById("saveDirectBtn");
  const resetDraftBtn = document.getElementById("resetDraftBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const countProdutos = document.getElementById("countProdutos");
  const countCategorias = document.getElementById("countCategorias");
  const toastEl = document.getElementById("adminToast");

  // Login DOM
  const loginOverlay = document.getElementById("loginOverlay");
  const loginForm = document.getElementById("loginForm");
  const loginPassword = document.getElementById("loginPassword");
  const togglePassBtn = document.getElementById("togglePassBtn");
  const loginError = document.getElementById("loginError");
  const loginSubmitBtn = document.getElementById("loginSubmitBtn");

  // Produtos DOM
  const productForm = document.getElementById("productForm");
  const productFormTitle = document.getElementById("productFormTitle");
  const submitProductBtn = document.getElementById("submitProductBtn");
  const cancelEditProductBtn = document.getElementById("cancelEditProductBtn");
  const prodCategoriaSelect = document.getElementById("prodCategoria");
  const prodShopeeAtivo = document.getElementById("prodShopeeAtivo");
  const prodShopeeUrl = document.getElementById("prodShopeeUrl");
  const shopeeToggleHint = document.getElementById("shopeeToggleHint");
  const adminFilterCategory = document.getElementById("adminFilterCategory");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const adminProductsList = document.getElementById("adminProductsList");

  // Upload DOM
  const uploadZone = document.getElementById("uploadZone");
  const prodImageFile = document.getElementById("prodImageFile");
  const pickImageBtn = document.getElementById("pickImageBtn");
  const imagePreviewWrap = document.getElementById("imagePreviewWrap");
  const imagePreview = document.getElementById("imagePreview");
  const uploadPlaceholder = document.getElementById("uploadPlaceholder");
  const imageMetaText = document.getElementById("imageMetaText");
  const prodImagePath = document.getElementById("prodImagePath");

  // Tamanhos e Cores DOM
  const sizePresets = document.getElementById("sizePresets");
  const customSizeInput = document.getElementById("customSizeInput");
  const addCustomSizeBtn = document.getElementById("addCustomSizeBtn");
  const selectedSizesList = document.getElementById("selectedSizesList");

  const colorPresetsWrap = document.getElementById("colorPresets");
  const customColorHex = document.getElementById("customColorHex");
  const customColorName = document.getElementById("customColorName");
  const addCustomColorBtn = document.getElementById("addCustomColorBtn");
  const selectedColorsList = document.getElementById("selectedColorsList");

  // Categorias DOM
  const categoryForm = document.getElementById("categoryForm");
  const catFormTitle = document.getElementById("catFormTitle");
  const submitCatBtn = document.getElementById("submitCatBtn");
  const cancelEditCatBtn = document.getElementById("cancelEditCatBtn");
  const catNomeInput = document.getElementById("catNome");
  const catIconeInput = document.getElementById("catIcone");
  const catPreviewIcon = document.getElementById("catPreviewIcon");
  const catPreviewName = document.getElementById("catPreviewName");
  const catPreviewSlug = document.getElementById("catPreviewSlug");
  const adminCategoriesList = document.getElementById("adminCategoriesList");

  // -------------------------------------------------------------------------
  // Utilitários
  // -------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 3600);
  }

  function slugify(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setStatus(text, isOnline) {
    if (saveStatusText) saveStatusText.textContent = text;
    if (saveStatusBadge) {
      saveStatusBadge.classList.toggle("status-badge--online", Boolean(isOnline));
    }
  }

  function updateCounters() {
    if (countProdutos) countProdutos.textContent = String(produtos.length);
    if (countCategorias) countCategorias.textContent = String(categorias.length);
  }

  function getCategoryName(catId) {
    const found = categorias.find((c) => c.id === catId);
    return found ? found.nome : catId;
  }

  function renderAllUI() {
    renderCategorySelects();
    renderCategoriesList();
    renderProductsList();
    updateCounters();
    updateCatPreview();
  }

  // -------------------------------------------------------------------------
  // Comunicação com API MongoDB + Fallback Local
  // -------------------------------------------------------------------------
  async function apiRequest(url, options) {
    const resp = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      ...options
    });

    if (resp.status === 401) {
      openLoginOverlay("Sua sessão expirou. Faça login novamente.");
      throw new Error("Sessão expirada.");
    }

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = data.details ? `${data.error || "Erro"} (${data.details})` : (data.error || `Erro na requisição (${resp.status})`);
      throw new Error(msg);
    }
    return data;
  }

  function loadLocalState() {
    let baseCats = Array.isArray(window.CATEGORIAS) ? JSON.parse(JSON.stringify(window.CATEGORIAS)) : [];
    let baseProds = Array.isArray(window.PRODUTOS) ? JSON.parse(JSON.stringify(window.PRODUTOS)) : [];

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categorias) && parsed.categorias.length) baseCats = parsed.categorias;
        if (Array.isArray(parsed.produtos)) baseProds = parsed.produtos;
      }
    } catch (_) {
      // fallback silencioso
    }

    categorias = baseCats;
    produtos = baseProds;
  }

  function persistLocalDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ categorias, produtos }));
      setStatus("Modo Local • Exporte js/produtos.js ou publique na Vercel", false);
    } catch (_) {
      showToast("Espaço local cheio! Clique em Backup produtos.js.");
    }
    updateCounters();
  }

  async function refreshFromMongo() {
    const data = await apiRequest("/api/catalogo", { method: "GET" });
    categorias = Array.isArray(data.categorias) ? data.categorias : [];
    produtos = Array.isArray(data.produtos) ? data.produtos : [];
    renderAllUI();
  }

  function openLoginOverlay(errorMsg) {
    if (!loginOverlay) return;
    loginOverlay.classList.add("is-open");
    if (errorMsg) {
      loginError.textContent = errorMsg;
      loginError.classList.add("is-visible");
    } else {
      loginError.classList.remove("is-visible");
    }
    setTimeout(() => loginPassword && loginPassword.focus(), 80);
  }

  function closeLoginOverlay() {
    if (!loginOverlay) return;
    loginOverlay.classList.remove("is-open");
    loginError.classList.remove("is-visible");
    if (loginPassword) loginPassword.value = "";
  }

  async function detectBackendAndInit() {
    if (window.location.protocol !== "file:") {
      try {
        const resp = await fetch("/api/auth", { cache: "no-store", credentials: "same-origin" });
        const contentType = resp.headers.get("content-type") || "";
        if (resp.ok && contentType.includes("application/json")) {
          const authState = await resp.json();
          apiMode = true;

          // Ajusta botões para modo MongoDB online
          if (saveDirectBtn) saveDirectBtn.style.display = "none";
          if (resetDraftBtn) resetDraftBtn.style.display = "none";
          if (logoutBtn) logoutBtn.style.display = "inline-flex";

          if (!authState.configured) {
            setStatus("Configure MONGODB_URI e ADMIN_PASSWORD na Vercel", false);
            loadLocalState();
            renderAllUI();
            showToast("Servidor detectado, mas falta configurar MONGODB_URI e ADMIN_PASSWORD na Vercel.");
            return;
          }

          if (!authState.authenticated) {
            setStatus("Aguardando login administrativo", false);
            openLoginOverlay("");
            return;
          }

          try {
            await refreshFromMongo();
            setStatus("MongoDB Atlas Conectado • Salva em tempo real", true);
          } catch (mongoErr) {
            setStatus("Erro na conexão com MongoDB Atlas", false);
            showToast(mongoErr.message || "Não foi possível conectar ao MongoDB Atlas.");
          }
          return;
        }
      } catch (_) {
        // Sem backend rodando — segue em modo local
      }
    }

    // Modo local / arquivo estático
    apiMode = false;
    setStatus("Modo Local • Sem servidor MongoDB ativo", false);
    loadLocalState();
    renderAllUI();
  }

  // Login & Logout Handlers
  if (togglePassBtn && loginPassword) {
    togglePassBtn.addEventListener("click", () => {
      loginPassword.type = loginPassword.type === "password" ? "text" : "password";
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const password = loginPassword.value;
      if (!password) return;

      loginSubmitBtn.disabled = true;
      loginSubmitBtn.textContent = "Verificando...";
      loginError.classList.remove("is-visible");

      try {
        await apiRequest("/api/auth", {
          method: "POST",
          body: JSON.stringify({ password })
        });
        closeLoginOverlay();
        try {
          await refreshFromMongo();
          setStatus("MongoDB Atlas Conectado • Salva em tempo real", true);
          showToast("Bem-vinda! Painel conectado ao MongoDB Atlas.");
        } catch (mongoErr) {
          setStatus("Erro na conexão com MongoDB Atlas", false);
          showToast(mongoErr.message || "Login ok, mas houve erro ao conectar no MongoDB.");
        }
      } catch (err) {
        loginError.textContent = err.message || "Senha incorreta.";
        loginError.classList.add("is-visible");
      } finally {
        loginSubmitBtn.disabled = false;
        loginSubmitBtn.textContent = "Entrar no Painel";
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await fetch("/api/auth", { method: "DELETE", credentials: "same-origin" });
      } catch (_) {
        // ignora erro de rede ao sair
      }
      setStatus("Sessão encerrada", false);
      openLoginOverlay("");
      showToast("Você saiu do painel com segurança.");
    });
  }

  // -------------------------------------------------------------------------
  // Abas do Painel
  // -------------------------------------------------------------------------
  document.querySelectorAll(".admin-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const tab = tabBtn.dataset.tab;
      document.querySelectorAll(".admin-tab").forEach((b) => b.classList.toggle("is-active", b === tabBtn));
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${tab}`));
    });
  });

  // -------------------------------------------------------------------------
  // Upload & Otimização Automática de Fotos (Canvas JPEG)
  // -------------------------------------------------------------------------
  function setImagePreview(src, label) {
    currentImageValue = src || "";
    if (currentImageValue) {
      imagePreview.src = currentImageValue;
      imagePreview.style.display = "block";
      uploadPlaceholder.style.display = "none";
      imageMetaText.textContent = label || "Foto pronta";
    } else {
      imagePreview.src = "";
      imagePreview.style.display = "none";
      uploadPlaceholder.style.display = "grid";
      imageMetaText.textContent = "Nenhuma foto selecionada";
    }
  }

  function optimizeImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Erro ao ler arquivo."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Arquivo não é uma imagem válida."));
        img.onload = () => {
          const maxSide = 900;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({ dataUrl, kb });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleFileSelection(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Selecione uma imagem (JPG, PNG ou WebP).");
      return;
    }
    try {
      imageMetaText.textContent = "Otimizando foto...";
      const { dataUrl, kb } = await optimizeImageFile(file);
      prodImagePath.value = "";
      setImagePreview(dataUrl, `Foto carregada e otimizada (${kb} KB)`);
      showToast("Foto otimizada com sucesso!");
    } catch (err) {
      showToast(err.message || "Não foi possível carregar a foto.");
    }
  }

  pickImageBtn.addEventListener("click", () => prodImageFile.click());
  imagePreviewWrap.addEventListener("click", () => prodImageFile.click());
  prodImageFile.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) handleFileSelection(e.target.files[0]);
  });

  uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("is-dragover");
  });
  uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("is-dragover"));
  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("is-dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileSelection(e.dataTransfer.files[0]);
  });

  prodImagePath.addEventListener("input", () => {
    const val = prodImagePath.value.trim();
    if (val) {
      setImagePreview(val, "Usando caminho/URL da imagem");
    } else if (!currentImageValue.startsWith("data:")) {
      setImagePreview("", "");
    }
  });

  // -------------------------------------------------------------------------
  // Seletor de Tamanhos e Cores
  // -------------------------------------------------------------------------
  function renderSelectedSizes() {
    sizePresets.querySelectorAll(".toggle-chip").forEach((chip) => {
      chip.classList.toggle("is-selected", selectedSizes.includes(chip.dataset.size));
    });

    selectedSizesList.innerHTML = selectedSizes
      .map(
        (s) =>
          `<span class="selected-tag">${escapeHtml(s)} <button type="button" data-remove-size="${escapeHtml(s)}" aria-label="Remover tamanho">×</button></span>`
      )
      .join("");
  }

  sizePresets.addEventListener("click", (e) => {
    const btn = e.target.closest(".toggle-chip");
    if (!btn) return;
    const size = btn.dataset.size;
    selectedSizes = selectedSizes.includes(size)
      ? selectedSizes.filter((s) => s !== size)
      : [...selectedSizes, size];
    renderSelectedSizes();
  });

  addCustomSizeBtn.addEventListener("click", () => {
    const val = customSizeInput.value.trim();
    if (!val) return;
    if (!selectedSizes.includes(val)) {
      selectedSizes.push(val);
      renderSelectedSizes();
    }
    customSizeInput.value = "";
  });

  selectedSizesList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-size]");
    if (!btn) return;
    selectedSizes = selectedSizes.filter((s) => s !== btn.dataset.removeSize);
    renderSelectedSizes();
  });

  function renderColorPresets() {
    colorPresetsWrap.innerHTML = COLOR_PRESETS.map(
      (c, i) => `
        <button type="button" class="color-preset-btn" data-preset-color="${i}">
          <span class="swatch" style="background-color:${c.hex};"></span>
          ${escapeHtml(c.nome)}
        </button>
      `
    ).join("");
  }

  function renderSelectedColors() {
    selectedColorsList.innerHTML = selectedColors
      .map(
        (c, idx) => `
          <span class="selected-tag">
            <span class="swatch" style="background-color:${escapeHtml(c.hex)};"></span>
            ${escapeHtml(c.nome)}
            <button type="button" data-remove-color="${idx}" aria-label="Remover cor">×</button>
          </span>
        `
      )
      .join("");
  }

  colorPresetsWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset-color]");
    if (!btn) return;
    const preset = COLOR_PRESETS[Number(btn.dataset.presetColor)];
    if (!preset) return;
    if (!selectedColors.some((c) => c.nome.toLowerCase() === preset.nome.toLowerCase())) {
      selectedColors.push({ ...preset });
      renderSelectedColors();
    }
  });

  addCustomColorBtn.addEventListener("click", () => {
    const nome = customColorName.value.trim();
    const hex = customColorHex.value || "#8E162B";
    if (!nome) {
      showToast("Digite o nome da cor para adicionar.");
      return;
    }
    selectedColors.push({ nome, hex });
    customColorName.value = "";
    renderSelectedColors();
  });

  selectedColorsList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-color]");
    if (!btn) return;
    selectedColors.splice(Number(btn.dataset.removeColor), 1);
    renderSelectedColors();
  });

  // -------------------------------------------------------------------------
  // Categorias
  // -------------------------------------------------------------------------
  function renderCategorySelects() {
    const prevProdCat = prodCategoriaSelect.value;
    const prevFilterCat = adminFilterCategory.value;

    prodCategoriaSelect.innerHTML = categorias
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.icone || "✦")} ${escapeHtml(c.nome)}</option>`)
      .join("");

    if (categorias.some((c) => c.id === prevProdCat)) {
      prodCategoriaSelect.value = prevProdCat;
    }

    adminFilterCategory.innerHTML =
      `<option value="todos">Todas categorias (${produtos.length})</option>` +
      categorias
        .map((c) => {
          const total = produtos.filter((p) => p.categoria === c.id).length;
          return `<option value="${escapeHtml(c.id)}">${escapeHtml(c.nome)} (${total})</option>`;
        })
        .join("");

    if (prevFilterCat === "todos" || categorias.some((c) => c.id === prevFilterCat)) {
      adminFilterCategory.value = prevFilterCat || "todos";
    }
  }

  function renderCategoriesList() {
    if (!categorias.length) {
      adminCategoriesList.innerHTML = `<p style="color:var(--ink-muted);">Nenhuma categoria cadastrada.</p>`;
      return;
    }

    adminCategoriesList.innerHTML = categorias
      .map((c, index) => {
        const count = produtos.filter((p) => p.categoria === c.id).length;
        return `
          <div class="admin-item admin-item--cat">
            <div class="admin-item__cat-orb">${escapeHtml(c.icone || "✦")}</div>
            <div class="admin-item__info">
              <div class="admin-item__title">${escapeHtml(c.nome)}</div>
              <div class="admin-item__meta">
                <span>ID: ${escapeHtml(c.id)}</span>
                <span>•</span>
                <span>${count} ${count === 1 ? "produto" : "produtos"}</span>
              </div>
            </div>
            <div class="admin-item__actions">
              <button type="button" class="icon-action" data-cat-move="up" data-cat-index="${index}" title="Subir" ${index === 0 ? "disabled" : ""}>↑</button>
              <button type="button" class="icon-action" data-cat-move="down" data-cat-index="${index}" title="Descer" ${index === categorias.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="icon-action" data-cat-edit="${escapeHtml(c.id)}" title="Editar">✎</button>
              <button type="button" class="icon-action icon-action--danger" data-cat-delete="${escapeHtml(c.id)}" title="Excluir">🗑</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function updateCatPreview() {
    const nome = catNomeInput.value.trim() || "Nova Categoria";
    const icone = catIconeInput.value.trim() || "✦";
    catPreviewName.textContent = nome;
    catPreviewIcon.textContent = icone;
    catPreviewSlug.textContent = `id: ${slugify(nome) || "nova-categoria"}`;
  }

  catNomeInput.addEventListener("input", updateCatPreview);
  catIconeInput.addEventListener("input", updateCatPreview);

  document.getElementById("iconPicker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-icon]");
    if (!btn) return;
    catIconeInput.value = btn.dataset.icon;
    updateCatPreview();
  });

  function resetCategoryForm() {
    editingCategoryOriginalId = null;
    categoryForm.reset();
    catIconeInput.value = "✦";
    catFormTitle.textContent = "Adicionar Nova Categoria";
    submitCatBtn.textContent = "+ Criar Categoria";
    cancelEditCatBtn.style.display = "none";
    updateCatPreview();
  }

  cancelEditCatBtn.addEventListener("click", resetCategoryForm);

  categoryForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = catNomeInput.value.trim();
    const icone = catIconeInput.value.trim() || "✦";
    if (!nome) return;

    const newSlug = slugify(nome) || `cat-${Date.now()}`;
    submitCatBtn.disabled = true;

    try {
      if (apiMode) {
        if (editingCategoryOriginalId) {
          await apiRequest("/api/categorias", {
            method: "PUT",
            body: JSON.stringify({ id: editingCategoryOriginalId, nome, icone })
          });
          showToast(`Categoria "${nome}" salva no MongoDB!`);
        } else {
          await apiRequest("/api/categorias", {
            method: "POST",
            body: JSON.stringify({ id: newSlug, nome, icone })
          });
          showToast(`Categoria "${nome}" publicada no ar!`);
        }
        await refreshFromMongo();
      } else {
        if (editingCategoryOriginalId) {
          const cat = categorias.find((c) => c.id === editingCategoryOriginalId);
          if (cat) {
            cat.nome = nome;
            cat.icone = icone;
            produtos.forEach((p) => {
              if (p.categoria === cat.id) p.categoriaLabel = nome;
            });
          }
          showToast(`Categoria "${nome}" atualizada!`);
        } else {
          if (categorias.some((c) => c.id === newSlug)) {
            showToast("Já existe uma categoria com esse nome.");
            return;
          }
          categorias.push({ id: newSlug, nome, icone });
          showToast(`Categoria "${nome}" adicionada!`);
        }
        persistLocalDraft();
        renderAllUI();
      }
      resetCategoryForm();
    } catch (err) {
      showToast(err.message || "Erro ao salvar categoria.");
    } finally {
      submitCatBtn.disabled = false;
    }
  });

  adminCategoriesList.addEventListener("click", async (e) => {
    const moveBtn = e.target.closest("[data-cat-move]");
    if (moveBtn) {
      const idx = Number(moveBtn.dataset.catIndex);
      const dir = moveBtn.dataset.catMove;
      const targetIdx = dir === "up" ? idx - 1 : idx + 1;
      if (targetIdx >= 0 && targetIdx < categorias.length) {
        [categorias[idx], categorias[targetIdx]] = [categorias[targetIdx], categorias[idx]];
        renderAllUI();
        if (apiMode) {
          try {
            await apiRequest("/api/categorias", {
              method: "PUT",
              body: JSON.stringify({ action: "reorder", ids: categorias.map((c) => c.id) })
            });
          } catch (err) {
            showToast(err.message);
            await refreshFromMongo();
          }
        } else {
          persistLocalDraft();
        }
      }
      return;
    }

    const editBtn = e.target.closest("[data-cat-edit]");
    if (editBtn) {
      const cat = categorias.find((c) => c.id === editBtn.dataset.catEdit);
      if (!cat) return;
      editingCategoryOriginalId = cat.id;
      catNomeInput.value = cat.nome;
      catIconeInput.value = cat.icone || "✦";
      catFormTitle.textContent = `Editando: ${cat.nome}`;
      submitCatBtn.textContent = "Salvar Alterações da Categoria";
      cancelEditCatBtn.style.display = "inline-block";
      updateCatPreview();
      return;
    }

    const delBtn = e.target.closest("[data-cat-delete]");
    if (delBtn) {
      const catId = delBtn.dataset.catDelete;
      if (categorias.length <= 1) {
        showToast("Mantenha pelo menos 1 categoria na loja.");
        return;
      }
      const vinculados = produtos.filter((p) => p.categoria === catId).length;
      const msg =
        vinculados > 0
          ? `Esta categoria tem ${vinculados} produto(s). Se excluir, eles serão movidos para outra categoria. Continuar?`
          : `Excluir a categoria "${getCategoryName(catId)}"?`;
      if (!confirm(msg)) return;

      try {
        if (apiMode) {
          await apiRequest(`/api/categorias?id=${encodeURIComponent(catId)}`, { method: "DELETE" });
          await refreshFromMongo();
        } else {
          categorias = categorias.filter((c) => c.id !== catId);
          const fallbackCat = categorias[0];
          produtos.forEach((p) => {
            if (p.categoria === catId) {
              p.categoria = fallbackCat.id;
              p.categoriaLabel = fallbackCat.nome;
            }
          });
          persistLocalDraft();
          renderAllUI();
        }
        showToast("Categoria removida.");
      } catch (err) {
        showToast(err.message || "Erro ao excluir categoria.");
      }
    }
  });

  // -------------------------------------------------------------------------
  // Produtos
  // -------------------------------------------------------------------------
  function renderProductsList() {
    const filterCat = adminFilterCategory.value || "todos";
    const q = (adminSearchInput.value || "").trim().toLowerCase();

    const filtered = produtos
      .map((p, index) => ({ p, index }))
      .filter(({ p }) => {
        const matchCat = filterCat === "todos" || p.categoria === filterCat;
        const matchQ =
          !q ||
          (p.nome || "").toLowerCase().includes(q) ||
          getCategoryName(p.categoria).toLowerCase().includes(q) ||
          (p.badge || "").toLowerCase().includes(q);
        return matchCat && matchQ;
      });

    if (!filtered.length) {
      adminProductsList.innerHTML = `<p style="color:var(--ink-muted);padding:16px 4px;">Nenhum produto encontrado.</p>`;
      return;
    }

    adminProductsList.innerHTML = filtered
      .map(({ p, index }) => {
        const shopeeOn = p.shopeeAtivo !== false;
        const hasDirectLink = p.shopeeUrl && p.shopeeUrl.trim();
        return `
          <div class="admin-item">
            <img class="admin-item__thumb" src="${escapeHtml(p.imagem)}" alt="${escapeHtml(p.nome)}">
            <div class="admin-item__info">
              <div class="admin-item__title">${escapeHtml(p.nome)}</div>
              <div class="admin-item__meta">
                <span class="admin-item__price">${escapeHtml(p.preco)}</span>
                <span>•</span>
                <span>${escapeHtml(getCategoryName(p.categoria))}</span>
                ${p.badge ? `<span>• ${escapeHtml(p.badge)}</span>` : ""}
                ${shopeeOn && hasDirectLink ? `<span>• Link próprio</span>` : ""}
              </div>
            </div>
            <div class="admin-item__actions">
              <button type="button" class="shopee-pill ${shopeeOn ? "shopee-pill--on" : ""}" data-prod-toggle-shopee="${escapeHtml(p.id)}" title="Clique para ${shopeeOn ? "desativar" : "ativar"} o botão da Shopee neste produto">
                ${shopeeOn ? "Shopee ON" : "Shopee OFF"}
              </button>
              <button type="button" class="icon-action" data-prod-move="up" data-prod-index="${index}" title="Subir na vitrine" ${index === 0 ? "disabled" : ""}>↑</button>
              <button type="button" class="icon-action" data-prod-move="down" data-prod-index="${index}" title="Descer na vitrine" ${index === produtos.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="icon-action" data-prod-edit="${escapeHtml(p.id)}" title="Editar">✎</button>
              <button type="button" class="icon-action" data-prod-dup="${escapeHtml(p.id)}" title="Duplicar">⧉</button>
              <button type="button" class="icon-action icon-action--danger" data-prod-delete="${escapeHtml(p.id)}" title="Excluir">🗑</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function syncShopeeFieldUI() {
    if (!prodShopeeAtivo || !prodShopeeUrl) return;
    const enabled = prodShopeeAtivo.checked;
    prodShopeeUrl.disabled = !enabled;
    if (shopeeToggleHint) {
      shopeeToggleHint.textContent = enabled
        ? "Ativado — clientes podem comprar na Shopee ou chamar no WhatsApp"
        : "Desativado — este produto exibirá apenas o botão do WhatsApp";
    }
  }

  if (prodShopeeAtivo) {
    prodShopeeAtivo.addEventListener("change", syncShopeeFieldUI);
    syncShopeeFieldUI();
  }

  function resetProductForm() {
    editingProductId = null;
    productForm.reset();
    document.getElementById("prodId").value = "";
    if (prodShopeeAtivo) prodShopeeAtivo.checked = true;
    syncShopeeFieldUI();
    prodImageFile.value = "";
    prodImagePath.value = "";
    setImagePreview("", "");
    selectedSizes = ["P", "M", "G", "GG"];
    selectedColors = [];
    renderSelectedSizes();
    renderSelectedColors();
    productFormTitle.textContent = "Adicionar Novo Produto";
    submitProductBtn.textContent = "+ Adicionar Produto à Vitrine";
    cancelEditProductBtn.style.display = "none";
  }

  cancelEditProductBtn.addEventListener("click", resetProductForm);

  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("prodNome").value.trim();
    const categoria = prodCategoriaSelect.value;
    const preco = document.getElementById("prodPreco").value.trim();
    const precoAntigo = document.getElementById("prodPrecoAntigo").value.trim();
    const badge = document.getElementById("prodBadge").value.trim();
    const parcelamento = document.getElementById("prodParcelamento").value.trim();
    const shopeeUrl = document.getElementById("prodShopeeUrl").value.trim();
    const shopeeAtivo = prodShopeeAtivo ? prodShopeeAtivo.checked : true;
    const descricao = document.getElementById("prodDescricao").value.trim();
    const diferenciais = document
      .getElementById("prodDiferenciais")
      .value.split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const imagem = currentImageValue || prodImagePath.value.trim();
    if (!imagem) {
      showToast("Adicione uma foto do produto antes de salvar.");
      return;
    }

    const produtoObj = {
      id: editingProductId || `${slugify(nome) || "produto"}-${Date.now().toString(36)}`,
      nome,
      categoria,
      categoriaLabel: getCategoryName(categoria),
      badge,
      preco,
      precoAntigo,
      parcelamento: parcelamento || "Frete grátis com cupom Shopee",
      cores: selectedColors.length ? selectedColors : [{ nome: "Variadas", hex: "#C8A265" }],
      tamanhos: selectedSizes.length ? selectedSizes : ["P", "M", "G", "GG"],
      descricao: descricao || "Peça de fabricação própria com acabamento confortável e envio discreto.",
      diferenciais: diferenciais.length ? diferenciais : ["Acabamento de fábrica", "Embalagem 100% discreta"],
      imagem,
      shopeeUrl,
      shopeeAtivo,
      destaque: true
    };

    submitProductBtn.disabled = true;
    const originalBtnText = submitProductBtn.textContent;
    submitProductBtn.textContent = "Salvando...";

    try {
      if (apiMode) {
        if (editingProductId) {
          await apiRequest("/api/produtos", {
            method: "PUT",
            body: JSON.stringify(produtoObj)
          });
          showToast(`"${nome}" atualizado no MongoDB!`);
        } else {
          await apiRequest("/api/produtos", {
            method: "POST",
            body: JSON.stringify(produtoObj)
          });
          showToast(`"${nome}" publicado no ar agora!`);
        }
        await refreshFromMongo();
      } else {
        if (editingProductId) {
          const idx = produtos.findIndex((p) => p.id === editingProductId);
          if (idx !== -1) produtos[idx] = produtoObj;
          showToast(`Produto "${nome}" atualizado!`);
        } else {
          produtos.unshift(produtoObj);
          showToast(`Produto "${nome}" adicionado no topo da vitrine!`);
        }
        persistLocalDraft();
        renderAllUI();
      }
      resetProductForm();
    } catch (err) {
      showToast(err.message || "Erro ao salvar produto.");
      submitProductBtn.textContent = originalBtnText;
    } finally {
      submitProductBtn.disabled = false;
    }
  });

  adminFilterCategory.addEventListener("change", renderProductsList);
  adminSearchInput.addEventListener("input", renderProductsList);

  adminProductsList.addEventListener("click", async (e) => {
    const toggleBtn = e.target.closest("[data-prod-toggle-shopee]");
    if (toggleBtn) {
      const id = toggleBtn.dataset.prodToggleShopee;
      const item = produtos.find((p) => p.id === id);
      if (!item) return;
      const nextState = !(item.shopeeAtivo !== false);
      item.shopeeAtivo = nextState;
      renderProductsList();

      if (editingProductId === id && prodShopeeAtivo) {
        prodShopeeAtivo.checked = nextState;
        syncShopeeFieldUI();
      }

      if (apiMode) {
        try {
          await apiRequest("/api/produtos", {
            method: "PUT",
            body: JSON.stringify({ action: "toggleShopee", id, shopeeAtivo: nextState })
          });
          showToast(nextState ? `Link da Shopee ativado em "${item.nome}".` : `Link da Shopee desativado em "${item.nome}".`);
        } catch (err) {
          showToast(err.message || "Erro ao alterar link da Shopee.");
          await refreshFromMongo();
        }
      } else {
        persistLocalDraft();
        showToast(nextState ? `Link da Shopee ativado em "${item.nome}".` : `Link da Shopee desativado em "${item.nome}".`);
      }
      return;
    }

    const moveBtn = e.target.closest("[data-prod-move]");
    if (moveBtn) {
      const idx = Number(moveBtn.dataset.prodIndex);
      const dir = moveBtn.dataset.prodMove;
      const targetIdx = dir === "up" ? idx - 1 : idx + 1;
      if (targetIdx >= 0 && targetIdx < produtos.length) {
        [produtos[idx], produtos[targetIdx]] = [produtos[targetIdx], produtos[idx]];
        renderProductsList();
        if (apiMode) {
          try {
            await apiRequest("/api/produtos", {
              method: "PUT",
              body: JSON.stringify({ action: "reorder", ids: produtos.map((p) => p.id) })
            });
          } catch (err) {
            showToast(err.message);
            await refreshFromMongo();
          }
        } else {
          persistLocalDraft();
        }
      }
      return;
    }

    const editBtn = e.target.closest("[data-prod-edit]");
    if (editBtn) {
      const p = produtos.find((item) => item.id === editBtn.dataset.prodEdit);
      if (!p) return;

      editingProductId = p.id;
      document.getElementById("prodId").value = p.id;
      document.getElementById("prodNome").value = p.nome || "";
      prodCategoriaSelect.value = p.categoria || (categorias[0] && categorias[0].id) || "";
      document.getElementById("prodBadge").value = p.badge || "";
      document.getElementById("prodPreco").value = p.preco || "";
      document.getElementById("prodPrecoAntigo").value = p.precoAntigo || "";
      document.getElementById("prodParcelamento").value = p.parcelamento || "";
      document.getElementById("prodShopeeUrl").value = p.shopeeUrl || "";
      if (prodShopeeAtivo) prodShopeeAtivo.checked = p.shopeeAtivo !== false;
      syncShopeeFieldUI();
      document.getElementById("prodDescricao").value = p.descricao || "";
      document.getElementById("prodDiferenciais").value = (p.diferenciais || []).join("\n");

      selectedSizes = Array.isArray(p.tamanhos) ? [...p.tamanhos] : [];
      selectedColors = Array.isArray(p.cores) ? p.cores.map((c) => ({ ...c })) : [];
      renderSelectedSizes();
      renderSelectedColors();

      if (p.imagem && !p.imagem.startsWith("data:")) {
        prodImagePath.value = p.imagem;
        setImagePreview(p.imagem, "Foto atual do produto");
      } else {
        prodImagePath.value = "";
        setImagePreview(p.imagem || "", "Foto salva no banco");
      }

      productFormTitle.textContent = `Editando: ${p.nome}`;
      submitProductBtn.textContent = "Salvar Alterações do Produto";
      cancelEditProductBtn.style.display = "inline-block";
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const dupBtn = e.target.closest("[data-prod-dup]");
    if (dupBtn) {
      const orig = produtos.find((item) => item.id === dupBtn.dataset.prodDup);
      if (!orig) return;
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = `${slugify(orig.nome) || "produto"}-${Date.now().toString(36)}`;
      copy.nome = `${orig.nome} (Cópia)`;

      try {
        if (apiMode) {
          await apiRequest("/api/produtos", {
            method: "POST",
            body: JSON.stringify(copy)
          });
          await refreshFromMongo();
        } else {
          produtos.unshift(copy);
          persistLocalDraft();
          renderAllUI();
        }
        showToast("Produto duplicado! Clique em ✎ para ajustar.");
      } catch (err) {
        showToast(err.message || "Erro ao duplicar produto.");
      }
      return;
    }

    const delBtn = e.target.closest("[data-prod-delete]");
    if (delBtn) {
      const p = produtos.find((item) => item.id === delBtn.dataset.prodDelete);
      if (!p) return;
      if (!confirm(`Excluir o produto "${p.nome}" da vitrine?`)) return;

      try {
        if (apiMode) {
          await apiRequest(`/api/produtos?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
          if (editingProductId === p.id) resetProductForm();
          await refreshFromMongo();
        } else {
          produtos = produtos.filter((item) => item.id !== p.id);
          if (editingProductId === p.id) resetProductForm();
          persistLocalDraft();
          renderAllUI();
        }
        showToast("Produto removido.");
      } catch (err) {
        showToast(err.message || "Erro ao excluir produto.");
      }
    }
  });

  // -------------------------------------------------------------------------
  // Exportar / Backup produtos.js
  // -------------------------------------------------------------------------
  function buildProdutosJsContent() {
    const header = [
      "/**",
      " * Catálogo de Categorias e Produtos — Bia Moda Íntima",
      ` * Exportado pelo Painel da Loja em ${new Date().toLocaleString("pt-BR")}`,
      " */"
    ].join("\n");

    return `${header}\nwindow.CATEGORIAS = ${JSON.stringify(categorias, null, 2)};\n\nwindow.PRODUTOS = ${JSON.stringify(produtos, null, 2)};\n`;
  }

  function downloadProdutosJs() {
    const content = buildProdutosJsContent();
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "produtos.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup produtos.js baixado com sucesso!");
  }

  document.getElementById("downloadJsBtn").addEventListener("click", downloadProdutosJs);

  if (saveDirectBtn) {
    saveDirectBtn.addEventListener("click", async () => {
      const content = buildProdutosJsContent();
      if (typeof window.showSaveFilePicker === "function") {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: "produtos.js",
            types: [
              {
                description: "Arquivo JavaScript (js/produtos.js)",
                accept: { "application/javascript": [".js"] }
              }
            ]
          });
          const writable = await handle.createWritable();
          await writable.write(content);
          await writable.close();
          setStatus("Arquivo js/produtos.js salvo no projeto!", false);
          showToast("Arquivo produtos.js salvo diretamente com sucesso!");
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      downloadProdutosJs();
    });
  }

  if (resetDraftBtn) {
    resetDraftBtn.addEventListener("click", () => {
      if (!confirm("Descartar alterações locais e recarregar o catálogo salvo em js/produtos.js?")) return;
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });
  }

  // -------------------------------------------------------------------------
  // Inicialização
  // -------------------------------------------------------------------------
  renderColorPresets();
  renderSelectedSizes();
  renderSelectedColors();
  detectBackendAndInit();
})();
