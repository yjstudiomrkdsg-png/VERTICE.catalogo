/**
 * Panel visual para cargar/editar prendas y generar productos.js / config.js
 * listos para subir a GitHub Pages.
 */
(function () {
  "use strict";

  const DRAFT_KEY = "vertice_admin_productos_v1";
  const PLACEHOLDER_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 848" fill="none">
        <rect width="600" height="848" fill="#ECEEF3"/>
        <path d="M225 260c0-20 18-35 75-35s75 15 75 35l48 52-40 44-24-22v256H241V334l-24 22-40-44 48-52Z" fill="#D5D9E4" stroke="#9AA1B2" stroke-width="6" stroke-linejoin="round"/>
        <text x="300" y="690" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="700" fill="#707585">VÉRTICE</text>
      </svg>`
    );

  const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Única"];

  const state = {
    products: loadInitialProducts(),
    config: Object.assign({}, window.TIENDA_CONFIG || {}),
    editingId: null,
    selectedSizes: ["S", "M", "L"],
    selectedColors: [],
    filter: ""
  };

  const el = {
    tabs: document.querySelectorAll(".admin-tab"),
    panels: document.querySelectorAll(".admin-tab-panel"),
    statTotal: document.getElementById("statTotal"),
    statAvailable: document.getElementById("statAvailable"),
    statSoldOut: document.getElementById("statSoldOut"),
    statCategories: document.getElementById("statCategories"),
    formHeading: document.getElementById("formHeading"),
    resetFormBtn: document.getElementById("resetFormBtn"),
    productForm: document.getElementById("productForm"),
    pNombre: document.getElementById("pNombre"),
    pCategoria: document.getElementById("pCategoria"),
    categorySuggestions: document.getElementById("categorySuggestions"),
    pPrecio: document.getElementById("pPrecio"),
    pPrecioAnt: document.getElementById("pPrecioAnt"),
    pEtiqueta: document.getElementById("pEtiqueta"),
    pImagen: document.getElementById("pImagen"),
    pImagenesExtra: document.getElementById("pImagenesExtra"),
    pDesc: document.getElementById("pDesc"),
    sizeCheckGrid: document.getElementById("sizeCheckGrid"),
    customSizeInput: document.getElementById("customSizeInput"),
    addCustomSizeBtn: document.getElementById("addCustomSizeBtn"),
    colorHexInput: document.getElementById("colorHexInput"),
    colorNameInput: document.getElementById("colorNameInput"),
    addColorBtn: document.getElementById("addColorBtn"),
    colorChipsList: document.getElementById("colorChipsList"),
    pDisponible: document.getElementById("pDisponible"),
    pDestacado: document.getElementById("pDestacado"),
    saveProductBtn: document.getElementById("saveProductBtn"),
    livePreview: document.getElementById("livePreview"),
    listCount: document.getElementById("listCount"),
    adminSearchInput: document.getElementById("adminSearchInput"),
    adminProductList: document.getElementById("adminProductList"),
    downloadProductsBtn: document.getElementById("downloadProductsBtn"),
    exportProductsTopBtn: document.getElementById("exportProductsTopBtn"),
    copyProductsBtn: document.getElementById("copyProductsBtn"),
    reloadFromFileBtn: document.getElementById("reloadFromFileBtn"),
    cNombre: document.getElementById("cNombre"),
    cSubtitulo: document.getElementById("cSubtitulo"),
    cAnuncio: document.getElementById("cAnuncio"),
    cWhatsapp: document.getElementById("cWhatsapp"),
    cWhatsappVisible: document.getElementById("cWhatsappVisible"),
    cInstagram: document.getElementById("cInstagram"),
    cInstagramUrl: document.getElementById("cInstagramUrl"),
    cDireccion: document.getElementById("cDireccion"),
    cHorario: document.getElementById("cHorario"),
    cSimbolo: document.getElementById("cSimbolo"),
    cTasaBs: document.getElementById("cTasaBs"),
    cEnvioGratis: document.getElementById("cEnvioGratis"),
    cMostrarBs: document.getElementById("cMostrarBs"),
    cUsarBcvAuto: document.getElementById("cUsarBcvAuto"),
    cMensajeIntro: document.getElementById("cMensajeIntro"),
    downloadConfigBtn: document.getElementById("downloadConfigBtn"),
    copyConfigBtn: document.getElementById("copyConfigBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.toast.hidden = true), 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `prenda-${Date.now()}`;
  }

  function loadInitialProducts() {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignorar
    }
    return Array.isArray(window.PRODUCTOS) ? JSON.parse(JSON.stringify(window.PRODUCTOS)) : [];
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state.products));
    } catch {
      // Ignorar
    }
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function buildProductsJs() {
    return `/**
 * Lista de productos del catálogo.
 * Generado desde admin.html. Reemplaza este archivo en tu repositorio de GitHub.
 */
window.PRODUCTOS = ${JSON.stringify(state.products, null, 2)};\n`;
  }

  function readConfigFromForm() {
    return {
      nombre: el.cNombre.value.trim() || "Mi Tienda",
      subtitulo: el.cSubtitulo.value.trim(),
      anuncio: el.cAnuncio.value.trim(),
      whatsapp: el.cWhatsapp.value.replace(/\D/g, ""),
      whatsappVisible: el.cWhatsappVisible.value.trim(),
      instagram: el.cInstagram.value.trim(),
      instagramUrl: el.cInstagramUrl.value.trim(),
      direccion: el.cDireccion.value.trim(),
      horario: el.cHorario.value.trim(),
      moneda: "USD",
      simboloMoneda: el.cSimbolo.value.trim() || "$",
      mostrarBs: el.cMostrarBs.checked,
      usarTasaBcvAutomatica: el.cUsarBcvAuto.checked,
      tasaBs: Number(el.cTasaBs.value) || 0,
      tasaBsFecha: state.config.tasaBsFecha || "",
      envioGratisDesde: Number(el.cEnvioGratis.value) || 0,
      mensajeIntro: el.cMensajeIntro.value.trim() || "¡Hola VÉRTICE! Quiero pedir las siguientes franelas:"
    };
  }

  function buildConfigJs() {
    const cfg = readConfigFromForm();
    return `/**
 * Configuración principal de la tienda.
 * Generado desde admin.html. Reemplaza este archivo en tu repositorio de GitHub.
 */
window.TIENDA_CONFIG = ${JSON.stringify(cfg, null, 2)};\n`;
  }

  function fillConfigForm() {
    const c = state.config;
    el.cNombre.value = c.nombre || "";
    el.cSubtitulo.value = c.subtitulo || "";
    el.cAnuncio.value = c.anuncio || "";
    el.cWhatsapp.value = c.whatsapp || "";
    el.cWhatsappVisible.value = c.whatsappVisible || "";
    el.cInstagram.value = c.instagram || "";
    el.cInstagramUrl.value = c.instagramUrl || "";
    el.cDireccion.value = c.direccion || "";
    el.cHorario.value = c.horario || "";
    el.cSimbolo.value = c.simboloMoneda || "$";
    el.cTasaBs.value = c.tasaBs ?? 948.97;
    el.cEnvioGratis.value = c.envioGratisDesde ?? 0;
    el.cMostrarBs.checked = Boolean(c.mostrarBs);
    el.cUsarBcvAuto.checked = c.usarTasaBcvAutomatica !== false;
    el.cMensajeIntro.value = c.mensajeIntro || "";
  }

  function renderSizeChips() {
    const allSizes = [...new Set([...DEFAULT_SIZES, ...state.selectedSizes])];
    el.sizeCheckGrid.innerHTML = allSizes
      .map(
        (s) =>
          `<button type="button" class="size-chip ${state.selectedSizes.includes(s) ? "active" : ""}" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`
      )
      .join("");
  }

  function renderColorChips() {
    el.colorChipsList.innerHTML = state.selectedColors
      .map(
        (c, i) =>
          `<span class="color-chip-item">
            <span class="swatch-dot" style="background:${escapeHtml(c.hex)}"></span>
            <span>${escapeHtml(c.nombre)}</span>
            <button type="button" data-remove-color="${i}" aria-label="Quitar ${escapeHtml(c.nombre)}">&times;</button>
          </span>`
      )
      .join("");
  }

  function renderStats() {
    const total = state.products.length;
    const avail = state.products.filter((p) => p.disponible !== false).length;
    const cats = new Set(state.products.map((p) => p.categoria).filter(Boolean));
    el.statTotal.textContent = String(total);
    el.statAvailable.textContent = String(avail);
    el.statSoldOut.textContent = String(total - avail);
    el.statCategories.textContent = String(cats.size);
    el.listCount.textContent = String(total);
    el.categorySuggestions.innerHTML = [...cats]
      .map((c) => `<option value="${escapeHtml(c)}"></option>`)
      .join("");
  }

  function getBadgeClass(label, available) {
    if (!available) return "agotado";
    const lower = String(label || "").toLowerCase();
    if (lower.includes("oferta")) return "oferta";
    if (lower.includes("nuevo")) return "nuevo";
    return "";
  }

  function renderLivePreview() {
    const nombre = el.pNombre.value.trim() || "Nombre de la prenda";
    const categoria = el.pCategoria.value.trim() || "Categoría";
    const precio = Number(el.pPrecio.value) || 0;
    const precioAnt = Number(el.pPrecioAnt.value) || 0;
    const disponible = el.pDisponible.checked;
    const badge = !disponible ? "Agotado" : el.pEtiqueta.value;
    const badgeClass = getBadgeClass(badge, disponible);
    const imagen = el.pImagen.value.trim() || PLACEHOLDER_SVG;
    const symbol = (state.config && state.config.simboloMoneda) || "$";

    const swatches = state.selectedColors.length
      ? `<div class="product-swatches">${state.selectedColors
          .map((c) => `<span class="swatch-dot" style="background:${escapeHtml(c.hex)}" title="${escapeHtml(c.nombre)}"></span>`)
          .join("")}</div>`
      : "";

    el.livePreview.innerHTML = `
      <article class="product-card">
        <div class="product-media">
          <img src="${escapeHtml(imagen)}" alt="${escapeHtml(nombre)}" />
          ${badge ? `<span class="product-badge ${badgeClass}">${escapeHtml(badge)}</span>` : ""}
        </div>
        <div class="product-body">
          <span class="product-category">${escapeHtml(categoria)}</span>
          <h3 class="product-title">${escapeHtml(nombre)}</h3>
          ${swatches}
          <div class="product-footer">
            <div class="price-block">
              <span class="price-current">${symbol}${precio.toFixed(2)}</span>
              ${precioAnt > precio ? `<span class="price-old">${symbol}${precioAnt.toFixed(2)}</span>` : ""}
            </div>
            <button type="button" class="card-cta" ${!disponible ? "disabled" : ""}>
              ${disponible ? "Elegir talla" : "Agotado"}
            </button>
          </div>
        </div>
      </article>`;

    const img = el.livePreview.querySelector("img");
    if (img) img.onerror = () => (img.src = PLACEHOLDER_SVG);
  }

  function renderProductList() {
    const q = state.filter.trim().toLowerCase();
    const symbol = (state.config && state.config.simboloMoneda) || "$";
    const items = state.products.filter((p) => {
      if (!q) return true;
      return `${p.nombre} ${p.categoria} ${p.id}`.toLowerCase().includes(q);
    });

    if (!items.length) {
      el.adminProductList.innerHTML = `<p style="color:var(--ink-muted);margin:0;">No hay prendas que mostrar.</p>`;
      return;
    }

    el.adminProductList.innerHTML = items
      .map((p) => {
        const available = p.disponible !== false;
        const sizes = Array.isArray(p.tallas) && p.tallas.length ? p.tallas.join(", ") : "Sin tallas";
        return `
          <div class="admin-row">
            <div class="admin-row-img">
              <img src="${escapeHtml(p.imagen || PLACEHOLDER_SVG)}" alt="${escapeHtml(p.nombre)}" />
            </div>
            <div class="admin-row-content">
              <div class="admin-row-info">
                <strong>
                  ${escapeHtml(p.nombre)}
                  <span class="status-pill ${available ? "ok" : "off"}">${available ? "Disponible" : "Agotado"}</span>
                </strong>
                <div class="admin-row-meta">
                  ${escapeHtml(p.categoria)} · ${symbol}${Number(p.precio).toFixed(2)} · Tallas: ${escapeHtml(sizes)}
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="mini-btn" data-action="edit" data-id="${escapeHtml(p.id)}">Editar</button>
                <button type="button" class="mini-btn" data-action="toggle" data-id="${escapeHtml(p.id)}">${available ? "Marcar agotado" : "Activar"}</button>
                <button type="button" class="mini-btn" data-action="duplicate" data-id="${escapeHtml(p.id)}">Duplicar</button>
                <button type="button" class="mini-btn danger" data-action="delete" data-id="${escapeHtml(p.id)}">Eliminar</button>
              </div>
            </div>
          </div>`;
      })
      .join("");

    el.adminProductList.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => (img.src = PLACEHOLDER_SVG), { once: true });
    });
  }

  function resetForm() {
    state.editingId = null;
    el.productForm.reset();
    el.pDisponible.checked = true;
    el.pDestacado.checked = false;
    state.selectedSizes = ["S", "M", "L"];
    state.selectedColors = [];
    el.formHeading.textContent = "Agregar nueva prenda";
    el.saveProductBtn.textContent = "Agregar al catálogo";
    el.resetFormBtn.hidden = true;
    renderSizeChips();
    renderColorChips();
    renderLivePreview();
  }

  function loadProductIntoForm(product) {
    state.editingId = product.id;
    el.pNombre.value = product.nombre || "";
    el.pCategoria.value = product.categoria || "";
    el.pPrecio.value = product.precio ?? "";
    el.pPrecioAnt.value = product.precioAnterior || "";
    el.pEtiqueta.value = product.etiqueta || "";
    el.pImagen.value = product.imagen || "";
    const extras = Array.isArray(product.imagenes)
      ? product.imagenes.filter((img) => img && img !== product.imagen)
      : [];
    el.pImagenesExtra.value = extras.join("\n");
    el.pDesc.value = product.descripcion || "";
    el.pDisponible.checked = product.disponible !== false;
    el.pDestacado.checked = Boolean(product.destacado);
    state.selectedSizes = Array.isArray(product.tallas) ? [...product.tallas] : [];
    state.selectedColors = Array.isArray(product.colores)
      ? product.colores.map((c) => ({ nombre: c.nombre, hex: c.hex }))
      : [];

    el.formHeading.textContent = `Editando: ${product.nombre}`;
    el.saveProductBtn.textContent = "Guardar cambios";
    el.resetFormBtn.hidden = false;
    renderSizeChips();
    renderColorChips();
    renderLivePreview();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function uniqueId(base) {
    let candidate = slugify(base);
    let i = 2;
    while (state.products.some((p) => p.id === candidate)) {
      candidate = `${slugify(base)}-${i}`;
      i += 1;
    }
    return candidate;
  }

  function handleSaveProduct(e) {
    e.preventDefault();
    const nombre = el.pNombre.value.trim();
    const categoria = el.pCategoria.value.trim();
    const precio = Number(el.pPrecio.value);
    const imagen = el.pImagen.value.trim();

    if (!nombre || !categoria || !imagen || Number.isNaN(precio) || precio <= 0) {
      showToast("Completa nombre, categoría, precio e imagen");
      return;
    }

    const precioAnteriorVal = Number(el.pPrecioAnt.value);
    const extras = el.pImagenesExtra.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const imagenes = [imagen, ...extras.filter((u) => u !== imagen)];

    const payload = {
      id: state.editingId || uniqueId(nombre),
      nombre,
      categoria,
      precio,
      precioAnterior: precioAnteriorVal > precio ? precioAnteriorVal : null,
      etiqueta: el.pEtiqueta.value,
      descripcion: el.pDesc.value.trim(),
      imagen,
      imagenes,
      tallas: [...state.selectedSizes],
      colores: state.selectedColors.map((c) => ({ nombre: c.nombre, hex: c.hex })),
      disponible: el.pDisponible.checked,
      destacado: el.pDestacado.checked
    };

    if (state.editingId) {
      const idx = state.products.findIndex((p) => p.id === state.editingId);
      if (idx !== -1) state.products[idx] = payload;
      showToast("Prenda actualizada (recuerda descargar productos.js)");
    } else {
      state.products.unshift(payload);
      showToast("Prenda agregada (recuerda descargar productos.js)");
    }

    saveDraft();
    renderStats();
    renderProductList();
    resetForm();
  }

  function bindEvents() {
    // Pestañas
    el.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.tab;
        el.tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        el.panels.forEach((p) => {
          p.hidden = p.id !== `tab-${target}`;
        });
      });
    });

    // Live preview
    el.productForm.addEventListener("input", renderLivePreview);
    el.productForm.addEventListener("change", renderLivePreview);
    el.productForm.addEventListener("submit", handleSaveProduct);
    el.resetFormBtn.addEventListener("click", resetForm);

    // Tallas
    el.sizeCheckGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-size]");
      if (!btn) return;
      const size = btn.dataset.size;
      if (state.selectedSizes.includes(size)) {
        state.selectedSizes = state.selectedSizes.filter((s) => s !== size);
      } else {
        state.selectedSizes.push(size);
      }
      renderSizeChips();
    });

    el.addCustomSizeBtn.addEventListener("click", () => {
      const val = el.customSizeInput.value.trim();
      if (!val) return;
      if (!state.selectedSizes.includes(val)) state.selectedSizes.push(val);
      el.customSizeInput.value = "";
      renderSizeChips();
    });

    // Colores
    el.addColorBtn.addEventListener("click", () => {
      const name = el.colorNameInput.value.trim();
      const hex = el.colorHexInput.value;
      if (!name) {
        showToast("Escribe el nombre del color");
        el.colorNameInput.focus();
        return;
      }
      state.selectedColors.push({ nombre: name, hex });
      el.colorNameInput.value = "";
      renderColorChips();
      renderLivePreview();
    });

    el.colorChipsList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-color]");
      if (!btn) return;
      state.selectedColors.splice(Number(btn.dataset.removeColor), 1);
      renderColorChips();
      renderLivePreview();
    });

    // Lista acciones
    el.adminSearchInput.addEventListener("input", (e) => {
      state.filter = e.target.value;
      renderProductList();
    });

    el.adminProductList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const idx = state.products.findIndex((p) => p.id === id);
      if (idx === -1) return;

      if (action === "edit") {
        loadProductIntoForm(state.products[idx]);
      } else if (action === "toggle") {
        state.products[idx].disponible = state.products[idx].disponible === false;
        saveDraft();
        renderStats();
        renderProductList();
      } else if (action === "duplicate") {
        const clone = JSON.parse(JSON.stringify(state.products[idx]));
        clone.id = uniqueId(`${clone.nombre}-copia`);
        clone.nombre = `${clone.nombre} (Copia)`;
        state.products.splice(idx + 1, 0, clone);
        saveDraft();
        renderStats();
        renderProductList();
        showToast("Prenda duplicada");
      } else if (action === "delete") {
        if (confirm(`¿Eliminar "${state.products[idx].nombre}"?`)) {
          state.products.splice(idx, 1);
          if (state.editingId === id) resetForm();
          saveDraft();
          renderStats();
          renderProductList();
          showToast("Prenda eliminada");
        }
      }
    });

    // Exportaciones productos.js
    const doDownloadProducts = () => {
      downloadFile("productos.js", buildProductsJs());
      showToast("Descargado productos.js");
    };
    el.downloadProductsBtn.addEventListener("click", doDownloadProducts);
    el.exportProductsTopBtn.addEventListener("click", doDownloadProducts);

    el.copyProductsBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildProductsJs());
        showToast("Código productos.js copiado");
      } catch {
        showToast("No se pudo copiar automáticamente");
      }
    });

    el.reloadFromFileBtn.addEventListener("click", () => {
      if (confirm("¿Descartar los cambios locales del panel y recargar la lista actual de productos.js?")) {
        localStorage.removeItem(DRAFT_KEY);
        state.products = Array.isArray(window.PRODUCTOS) ? JSON.parse(JSON.stringify(window.PRODUCTOS)) : [];
        resetForm();
        renderStats();
        renderProductList();
        showToast("Lista restaurada");
      }
    });

    // Exportaciones config.js
    el.downloadConfigBtn.addEventListener("click", () => {
      downloadFile("config.js", buildConfigJs());
      showToast("Descargado config.js");
    });

    el.copyConfigBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildConfigJs());
        showToast("Código config.js copiado");
      } catch {
        showToast("No se pudo copiar automáticamente");
      }
    });
  }

  fillConfigForm();
  renderSizeChips();
  renderColorChips();
  renderStats();
  renderProductList();
  renderLivePreview();
  bindEvents();
})();
