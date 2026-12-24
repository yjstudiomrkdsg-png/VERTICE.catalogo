/**
 * Panel de administración VÉRTICE con autenticación y catálogo en Supabase.
 */
(function () {
  "use strict";

  const DRAFT_KEY = "vertice_admin_productos_v1";
  const GH_SETTINGS_KEY = "vertice_github_settings_v1";
  const ANALYTICS_KEY = "vertice_analytics_v1";
  const ORDERS_KEY = "vertice_orders_v1";
  const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
  const MAX_PENDING_IMAGE_SIZE = 32 * 1024 * 1024;
  const IMAGE_EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };
  const supabaseConfig = window.SUPABASE_CONFIG || {};
  const supabaseClient =
    window.supabase && supabaseConfig.url && supabaseConfig.publishableKey
      ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.publishableKey)
      : null;
  let catalogSyncQueue = Promise.resolve();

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

  const now = new Date();
  const state = {
    products: loadInitialProducts(),
    config: Object.assign({}, window.TIENDA_CONFIG || {}),
    editingId: null,
    selectedSizes: ["S", "M", "L", "XL"],
    selectedColors: [],
    filter: "",
    statusFilter: "all",
    previewDataUrl: "",
    pendingImageUploads: new Map(),
    isPublishingProducts: false,
    catalogReady: false,
    calYear: now.getFullYear(),
    calMonth: now.getMonth(),
    selectedOrderDate: ""
  };

  const el = {
    authGate: document.getElementById("authGate"),
    authForm: document.getElementById("authForm"),
    authEmail: document.getElementById("authEmail"),
    authPassword: document.getElementById("authPassword"),
    authError: document.getElementById("authError"),
    adminApp: document.getElementById("adminApp"),
    lockPanelBtn: document.getElementById("lockPanelBtn"),
    catalogStatus: document.getElementById("catalogStatus"),

    tabs: document.querySelectorAll(".admin-tab"),
    panels: document.querySelectorAll(".admin-tab-panel"),
    statTotal: document.getElementById("statTotal"),
    statVisible: document.getElementById("statVisible"),
    statHidden: document.getElementById("statHidden"),
    statSoldOut: document.getElementById("statSoldOut"),

    bulkPriceInput: document.getElementById("bulkPriceInput"),
    applyBulkPriceBtn: document.getElementById("applyBulkPriceBtn"),
    showAllBtn: document.getElementById("showAllBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),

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
    pImagenFile: document.getElementById("pImagenFile"),
    pImagenesExtra: document.getElementById("pImagenesExtra"),
    pImagenesFiles: document.getElementById("pImagenesFiles"),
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
    pOculto: document.getElementById("pOculto"),
    saveProductBtn: document.getElementById("saveProductBtn"),
    livePreview: document.getElementById("livePreview"),
    listCount: document.getElementById("listCount"),
    adminStatusFilter: document.getElementById("adminStatusFilter"),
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
    cPersonalizadoActivo: document.getElementById("cPersonalizadoActivo"),
    cPersonalizadoTitulo: document.getElementById("cPersonalizadoTitulo"),
    cPersonalizadoTexto: document.getElementById("cPersonalizadoTexto"),
    cMensajeIntro: document.getElementById("cMensajeIntro"),
    cAnalyticsWebhook: document.getElementById("cAnalyticsWebhook"),
    downloadConfigBtn: document.getElementById("downloadConfigBtn"),
    copyConfigBtn: document.getElementById("copyConfigBtn"),

    refreshAnalyticsBtn: document.getElementById("refreshAnalyticsBtn"),
    exportOrdersCsvBtn: document.getElementById("exportOrdersCsvBtn"),
    kpiVisits: document.getElementById("kpiVisits"),
    kpiAvgDuration: document.getElementById("kpiAvgDuration"),
    kpiSearches: document.getElementById("kpiSearches"),
    kpiOrdersTotal: document.getElementById("kpiOrdersTotal"),
    calPrevBtn: document.getElementById("calPrevBtn"),
    calNextBtn: document.getElementById("calNextBtn"),
    calMonthLabel: document.getElementById("calMonthLabel"),
    calendarDays: document.getElementById("calendarDays"),
    calAllDaysBtn: document.getElementById("calAllDaysBtn"),
    calTodayBtn: document.getElementById("calTodayBtn"),
    ordersDateLabel: document.getElementById("ordersDateLabel"),
    toggleManualOrderBtn: document.getElementById("toggleManualOrderBtn"),
    manualOrderForm: document.getElementById("manualOrderForm"),
    mCliente: document.getElementById("mCliente"),
    mFecha: document.getElementById("mFecha"),
    mTotalUsd: document.getElementById("mTotalUsd"),
    mDetalle: document.getElementById("mDetalle"),
    mEntrega: document.getElementById("mEntrega"),
    cancelManualOrderBtn: document.getElementById("cancelManualOrderBtn"),
    ordersList: document.getElementById("ordersList"),
    topSearchesList: document.getElementById("topSearchesList"),
    topProductsList: document.getElementById("topProductsList"),
    topCategoriesList: document.getElementById("topCategoriesList"),
    deviceBreakdown: document.getElementById("deviceBreakdown"),
    clearAnalyticsBtn: document.getElementById("clearAnalyticsBtn"),
    visitsTableBody: document.getElementById("visitsTableBody"),

    ghRepo: document.getElementById("ghRepo"),
    ghBranch: document.getElementById("ghBranch"),
    ghToken: document.getElementById("ghToken"),
    ghRemember: document.getElementById("ghRemember"),
    publishProductsGhBtn: document.getElementById("publishProductsGhBtn"),
    publishConfigGhBtn: document.getElementById("publishConfigGhBtn"),
    ghStatus: document.getElementById("ghStatus"),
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
    return (
      String(str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `prenda-${Date.now()}`
    );
  }

  // Autenticación
  function unlockPanel() {
    el.authGate.hidden = true;
    el.adminApp.hidden = false;
  }

  async function lockPanel() {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      showToast(`No se pudo cerrar la sesión: ${error.message}`);
      return;
    }
    state.catalogReady = false;
    el.adminApp.hidden = true;
    el.authGate.hidden = false;
    el.authEmail.value = "";
    el.authPassword.value = "";
    el.authError.hidden = true;
    el.authEmail.focus();
  }

  function showAuthError(message) {
    el.authError.textContent = message;
    el.authError.hidden = false;
  }

  async function loadCatalogFromSupabase() {
    const { data, error } = await supabaseClient
      .from("catalog_products")
      .select("id, product, sort_order")
      .order("sort_order", { ascending: true });
    if (error) throw error;

    if (data.length === 0) {
      const initialProducts = state.products.map((product) => ({ ...product }));
      if (initialProducts.length) {
        const rows = initialProducts.map((product, index) => ({
          id: String(product.id),
          product,
          sort_order: index
        }));
        const { error: importError } = await supabaseClient
          .from("catalog_products")
          .upsert(rows, { onConflict: "id" });
        if (importError) throw importError;
      }
      state.products = initialProducts;
    } else {
      state.products = data.map((row) => row.product);
    }
    state.catalogReady = true;
    writeDraftLocally();
    setCatalogStatus("Catálogo conectado y sincronizado con Supabase.");
    renderStats();
    renderProductList();
  }

  async function verifyAdminAndLoad(user) {
    const { data, error } = await supabaseClient
      .from("catalog_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Esta cuenta todavía no tiene permisos para administrar el catálogo.");
    await loadCatalogFromSupabase();
    unlockPanel();
  }

  async function checkInitialAuth() {
    if (!supabaseClient) {
      showAuthError("No se pudo conectar con Supabase. Recarga la página o avisa al administrador del sitio.");
      return;
    }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      showAuthError(`No se pudo comprobar la sesión: ${error.message}`);
      return;
    }
    if (!data.session) return;
    try {
      await verifyAdminAndLoad(data.session.user);
    } catch (authError) {
      await supabaseClient.auth.signOut();
      showAuthError(authError.message);
    }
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

  function writeDraftLocally() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state.products));
    } catch {
      // Ignorar
    }
  }

  async function syncCatalogSnapshot(snapshot) {
    const { data, error } = await supabaseClient.from("catalog_products").select("id");
    if (error) throw error;

    const productIds = new Set(snapshot.map((product) => String(product.id)));
    const removedIds = data.map((row) => row.id).filter((id) => !productIds.has(id));
    if (removedIds.length) {
      const { error: deleteError } = await supabaseClient
        .from("catalog_products")
        .delete()
        .in("id", removedIds);
      if (deleteError) throw deleteError;
    }

    if (snapshot.length) {
      const rows = snapshot.map((product, index) => ({
        id: String(product.id),
        product,
        sort_order: index
      }));
      const { error: upsertError } = await supabaseClient
        .from("catalog_products")
        .upsert(rows, { onConflict: "id" });
      if (upsertError) throw upsertError;
    }
  }

  function setCatalogStatus(message, isError) {
    el.catalogStatus.textContent = message;
    el.catalogStatus.classList.toggle("error", Boolean(isError));
  }

  function saveDraft() {
    writeDraftLocally();
    if (!state.catalogReady || !supabaseClient) return catalogSyncQueue;

    const snapshot = state.products.map((product) => ({ ...product }));
    catalogSyncQueue = catalogSyncQueue
      .then(() => syncCatalogSnapshot(snapshot))
      .then(() => setCatalogStatus("Cambios guardados en Supabase."))
      .catch((error) => {
        console.error("No se pudo guardar el catálogo en Supabase.", error);
        setCatalogStatus(`No se pudo guardar en la nube: ${error.message}`, true);
      });
    return catalogSyncQueue;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/javascript;charset=utf-8" });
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
 * Catálogo de prendas y diseños VÉRTICE.
 * Generado desde el Panel de administración.
 */
window.PRODUCTOS = ${JSON.stringify(state.products, null, 2)};\n`;
  }

  function readConfigFromForm() {
    return {
      nombre: el.cNombre.value.trim() || "VÉRTICE",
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
      personalizadoActivo: el.cPersonalizadoActivo.checked,
      personalizadoTitulo:
        el.cPersonalizadoTitulo.value.trim() || "¿Quieres un diseño único? Personalizamos tu prenda",
      personalizadoTexto:
        el.cPersonalizadoTexto.value.trim() ||
        "Tú mandas: elige el estampado, tamaño del diseño, color, tipo de tela, talla y la cantidad que necesites.",
      analyticsWebhookUrl: el.cAnalyticsWebhook.value.trim(),
      mensajeIntro: el.cMensajeIntro.value.trim() || "¡Hola VÉRTICE! Quiero pedir estas prendas:"
    };
  }

  function buildConfigJs() {
    const cfg = readConfigFromForm();
    return `/**
 * Configuración principal de VÉRTICE.
 * Generado desde el Panel de administración.
 */
window.TIENDA_CONFIG = ${JSON.stringify(cfg, null, 2)};\n`;
  }

  function fillConfigForm() {
    const c = state.config;
    el.cNombre.value = c.nombre || "VÉRTICE";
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
    el.cPersonalizadoActivo.checked = c.personalizadoActivo !== false;
    el.cPersonalizadoTitulo.value =
      c.personalizadoTitulo || "¿Quieres un diseño único? Personalizamos tu prenda";
    el.cPersonalizadoTexto.value =
      c.personalizadoTexto ||
      "Tú mandas: elige el estampado, tamaño del diseño, color, tipo de tela, talla y la cantidad que necesites.";
    el.cAnalyticsWebhook.value = c.analyticsWebhookUrl || "";
    el.cMensajeIntro.value = c.mensajeIntro || "";
  }

  function renderSizeChips() {
    const allSizes = [...new Set([...DEFAULT_SIZES, ...state.selectedSizes])];
    el.sizeCheckGrid.innerHTML = allSizes
      .map(
        (s) =>
          `<button type="button" class="size-chip ${state.selectedSizes.includes(s) ? "active" : ""}" data-size="${escapeHtml(
            s
          )}">${escapeHtml(s)}</button>`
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
    const hiddenCount = state.products.filter((p) => p.oculto).length;
    const visibleCount = total - hiddenCount;
    const soldOutCount = state.products.filter((p) => p.disponible === false).length;
    const cats = new Set(state.products.map((p) => p.categoria).filter(Boolean));

    el.statTotal.textContent = String(total);
    el.statVisible.textContent = String(visibleCount);
    el.statHidden.textContent = String(hiddenCount);
    el.statSoldOut.textContent = String(soldOutCount);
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
    const categoria = el.pCategoria.value.trim() || "Categoría / estilo";
    const precio = Number(el.pPrecio.value) || 0;
    const precioAnt = Number(el.pPrecioAnt.value) || 0;
    const disponible = el.pDisponible.checked;
    const oculto = el.pOculto.checked;
    const badge = oculto ? "Oculto" : !disponible ? "Agotado" : el.pEtiqueta.value;
    const badgeClass = oculto ? "agotado" : getBadgeClass(badge, disponible);
    const imagen = state.previewDataUrl || el.pImagen.value.trim() || PLACEHOLDER_SVG;
    const symbol = (state.config && state.config.simboloMoneda) || "$";

    const swatches = state.selectedColors.length
      ? `<div class="product-swatches">${state.selectedColors
          .map(
            (c) =>
              `<span class="swatch-dot" style="background:${escapeHtml(c.hex)}" title="${escapeHtml(c.nombre)}"></span>`
          )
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
      if (state.statusFilter === "visible" && p.oculto) return false;
      if (state.statusFilter === "hidden" && !p.oculto) return false;
      if (state.statusFilter === "soldout" && p.disponible !== false) return false;
      if (!q) return true;
      return `${p.nombre} ${p.categoria} ${p.id}`.toLowerCase().includes(q);
    });

    if (!items.length) {
      el.adminProductList.innerHTML = `<p style="color:var(--ink-muted);margin:0;">No hay prendas que coincidan con el filtro.</p>`;
      return;
    }

    el.adminProductList.innerHTML = items
      .map((p) => {
        const available = p.disponible !== false;
        const hidden = Boolean(p.oculto);
        const sizes = Array.isArray(p.tallas) && p.tallas.length ? p.tallas.join(", ") : "Sin tallas";
        const pendingImage = state.pendingImageUploads.get(p.imagen);
        const imageSrc = pendingImage ? pendingImage.previewDataUrl : p.imagen;
        return `
          <div class="admin-row ${hidden ? "is-hidden-item" : ""}">
            <div class="admin-row-img">
              <img src="${escapeHtml(imageSrc || PLACEHOLDER_SVG)}" alt="${escapeHtml(p.nombre)}" />
            </div>
            <div class="admin-row-content">
              <div class="admin-row-info">
                <strong>
                  ${escapeHtml(p.nombre)}
                  <span class="status-pill ${available ? "ok" : "off"}">${available ? "Disponible" : "Agotado"}</span>
                  ${hidden ? `<span class="status-pill hidden-tag">Oculto</span>` : ""}
                </strong>
                <div class="admin-row-meta">
                  ${escapeHtml(p.categoria)} · ${symbol}${Number(p.precio).toFixed(2)} · Tallas: ${escapeHtml(sizes)}
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="mini-btn" data-action="up" data-id="${escapeHtml(p.id)}" title="Subir orden">↑</button>
                <button type="button" class="mini-btn" data-action="down" data-id="${escapeHtml(p.id)}" title="Bajar orden">↓</button>
                <button type="button" class="mini-btn" data-action="edit" data-id="${escapeHtml(p.id)}">Editar</button>
                <button type="button" class="mini-btn" data-action="hide" data-id="${escapeHtml(p.id)}">${hidden ? "Mostrar" : "Ocultar"}</button>
                <button type="button" class="mini-btn" data-action="toggle" data-id="${escapeHtml(p.id)}">${available ? "Agotar" : "Activar"}</button>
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
    state.previewDataUrl = "";
    el.productForm.reset();
    prunePendingImageUploads();
    el.pDisponible.checked = true;
    el.pDestacado.checked = false;
    el.pOculto.checked = false;
    state.selectedSizes = ["S", "M", "L", "XL"];
    state.selectedColors = [{ nombre: "Negra", hex: "#141416" }];
    el.formHeading.textContent = "Agregar nueva prenda";
    el.saveProductBtn.textContent = "Agregar al catálogo";
    el.resetFormBtn.hidden = true;
    renderSizeChips();
    renderColorChips();
    renderLivePreview();
  }

  function getReferencedProductImages() {
    const paths = new Set();
    state.products.forEach((product) => {
      if (product.imagen) paths.add(product.imagen);
      if (Array.isArray(product.imagenes)) {
        product.imagenes.forEach((path) => {
          if (path) paths.add(path);
        });
      }
    });
    return paths;
  }

  function prunePendingImageUploads() {
    const referencedImages = getReferencedProductImages();
    for (const path of state.pendingImageUploads.keys()) {
      if (!referencedImages.has(path)) state.pendingImageUploads.delete(path);
    }
  }

  function loadProductIntoForm(product) {
    state.editingId = product.id;
    state.previewDataUrl = "";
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
    el.pOculto.checked = Boolean(product.oculto);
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

  async function handleSaveProduct(e) {
    e.preventDefault();
    const nombre = el.pNombre.value.trim();
    const categoria = el.pCategoria.value.trim();
    const precio = Number(el.pPrecio.value);
    const imagen = el.pImagen.value.trim();

    if (!nombre || !categoria || !imagen || Number.isNaN(precio) || precio <= 0) {
      showToast("Completa nombre, categoría/estilo, precio e imagen");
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
      destacado: el.pDestacado.checked,
      oculto: el.pOculto.checked
    };

    el.saveProductBtn.disabled = true;
    try {
      const wasEditing = Boolean(state.editingId);
      const productWithUploadedImages = await uploadPendingProductImages(payload);
      if (state.editingId) {
        const idx = state.products.findIndex((p) => p.id === state.editingId);
        if (idx !== -1) state.products[idx] = productWithUploadedImages;
      } else {
        state.products.unshift(productWithUploadedImages);
      }

      await saveDraft();
      if (el.catalogStatus.classList.contains("error")) {
        throw new Error(el.catalogStatus.textContent);
      }

      renderStats();
      renderProductList();
      resetForm();
      showToast(wasEditing ? "Prenda guardada en la nube" : "Prenda publicada en la nube");
    } catch (error) {
      console.error("No se pudo guardar la prenda.", error);
      showToast(`No se pudo guardar: ${error.message}`);
    } finally {
      el.saveProductBtn.disabled = false;
    }
  }

  function loadStorageJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorageJson(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignorar
    }
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${rem}s`;
  }

  function renderMetricBars(container, mapObj, emptyMsg, suffix) {
    const entries = Object.entries(mapObj || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
    if (!entries.length) {
      container.innerHTML = `<p style="color:var(--ink-muted);font-size:0.82rem;margin:0;">${escapeHtml(emptyMsg)}</p>`;
      return;
    }
    const max = entries[0][1] || 1;
    container.innerHTML = entries
      .map(
        ([label, count]) => `
        <div class="metric-bar-item">
          <div class="metric-bar-head">
            <span>${escapeHtml(label)}</span>
            <strong>${count}${suffix || ""}</strong>
          </div>
          <div class="metric-bar-track">
            <div class="metric-bar-fill" style="width:${Math.max(8, Math.round((count / max) * 100))}%"></div>
          </div>
        </div>`
      )
      .join("");
  }

  function renderCalendar(orders) {
    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    el.calMonthLabel.textContent = `${monthNames[state.calMonth]} ${state.calYear}`;

    const countsByDate = {};
    orders.forEach((o) => {
      if (o.date) countsByDate[o.date] = (countsByDate[o.date] || 0) + 1;
    });

    const firstDay = new Date(state.calYear, state.calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;

    let html = "";
    for (let i = 0; i < startOffset; i += 1) {
      html += `<div class="cal-day empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${state.calYear}-${String(state.calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const count = countsByDate[dateStr] || 0;
      const classes = [
        "cal-day",
        dateStr === todayStr ? "today" : "",
        state.selectedOrderDate === dateStr ? "selected" : "",
        count > 0 ? "has-orders" : ""
      ]
        .filter(Boolean)
        .join(" ");

      html += `
        <button type="button" class="${classes}" data-cal-date="${dateStr}">
          <span>${d}</span>
          ${count > 0 ? `<span class="cal-count">${count}</span>` : ""}
        </button>`;
    }
    el.calendarDays.innerHTML = html;
  }

  function renderOrders(orders) {
    const filtered = state.selectedOrderDate
      ? orders.filter((o) => o.date === state.selectedOrderDate)
      : orders;

    el.ordersDateLabel.textContent = state.selectedOrderDate
      ? `Pedidos del ${state.selectedOrderDate} (${filtered.length})`
      : `Mostrando todos los pedidos (${filtered.length})`;

    if (!filtered.length) {
      el.ordersList.innerHTML = `<p style="color:var(--ink-muted);margin:0;font-size:0.86rem;">No hay pedidos registrados${
        state.selectedOrderDate ? " para este día" : ""
      }.</p>`;
      return;
    }

    const statuses = ["Pendiente", "Confirmado", "Entregado", "Cancelado"];
    el.ordersList.innerHTML = filtered
      .map((o) => {
        const itemsText = Array.isArray(o.items) && o.items.length
          ? o.items
              .map(
                (i) =>
                  `${i.cantidad}x ${i.nombre}${i.talla ? ` (${i.talla})` : ""}${i.color ? ` [${i.color}]` : ""}`
              )
              .join(" · ")
          : o.detalle || o.notas || "Consulta personalizada";
        const timeStr = o.createdAt
          ? new Date(o.createdAt).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" })
          : "";

        return `
          <div class="order-row">
            <div class="order-row-top">
              <div>
                <span class="order-id-tag">${escapeHtml(o.id || "PED")}</span>
                <span class="order-type-pill">${escapeHtml(o.tipo || "Catálogo")}</span>
                <strong style="margin-left:8px;">${escapeHtml(o.cliente || "Cliente")}</strong>
              </div>
              <span class="order-row-meta">${escapeHtml(o.date || "")} ${escapeHtml(timeStr)}</span>
            </div>
            <div class="order-row-items">${escapeHtml(itemsText)}</div>
            <div class="order-row-meta">
              ${o.entrega ? `Entrega: <strong>${escapeHtml(o.entrega)}</strong>` : ""}
              ${o.direccion ? ` · ${escapeHtml(o.direccion)}` : ""}
              ${o.telefono ? ` · Tel: ${escapeHtml(o.telefono)}` : ""}
              ${o.notas && Array.isArray(o.items) && o.items.length ? ` · Notas: ${escapeHtml(o.notas)}` : ""}
            </div>
            <div class="order-row-bottom">
              <div>
                <strong>$${Number(o.totalUsd || 0).toFixed(2)}</strong>
                ${
                  Number(o.totalBs) > 0
                    ? `<span class="order-row-meta"> (Bs. ${Number(o.totalBs).toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })})</span>`
                    : ""
                }
              </div>
              <div style="display:flex;gap:6px;align-items:center;">
                <select class="order-status-select" data-order-status="${escapeHtml(o.id)}" aria-label="Estado del pedido">
                  ${statuses
                    .map(
                      (st) =>
                        `<option value="${st}" ${o.estado === st ? "selected" : ""}>${st}</option>`
                    )
                    .join("")}
                </select>
                <button type="button" class="mini-btn danger" data-delete-order="${escapeHtml(o.id)}">Eliminar</button>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  function renderAnalyticsDashboard() {
    const store = loadStorageJson(ANALYTICS_KEY, {
      visits: [],
      searchCounts: {},
      categoryCounts: {},
      productViews: {},
      productCartAdds: {}
    });
    const orders = loadStorageJson(ORDERS_KEY, []);

    const visits = Array.isArray(store.visits) ? store.visits : [];
    const totalVisits = visits.length;
    const avgSec = totalVisits
      ? Math.round(visits.reduce((s, v) => s + (Number(v.durationSec) || 0), 0) / totalVisits)
      : 0;
    const totalSearches = Object.values(store.searchCounts || {}).reduce((s, n) => s + Number(n || 0), 0);
    const totalSalesUsd = orders
      .filter((o) => o.estado !== "Cancelado")
      .reduce((s, o) => s + (Number(o.totalUsd) || 0), 0);

    el.kpiVisits.textContent = String(totalVisits);
    el.kpiAvgDuration.textContent = formatDuration(avgSec);
    el.kpiSearches.textContent = String(totalSearches);
    el.kpiOrdersTotal.textContent = `${orders.length} · $${totalSalesUsd.toFixed(2)}`;

    renderCalendar(orders);
    renderOrders(orders);

    renderMetricBars(el.topSearchesList, store.searchCounts, "Aún no hay búsquedas registradas.", " búsquedas");

    // Combinar vistas + agregados al carrito para productos
    const combinedProducts = {};
    Object.entries(store.productViews || {}).forEach(([k, v]) => {
      combinedProducts[k] = Number(v || 0);
    });
    Object.entries(store.productCartAdds || {}).forEach(([k, v]) => {
      combinedProducts[`${k} (al carrito)`] = Number(v || 0);
    });
    renderMetricBars(el.topProductsList, combinedProducts, "Aún no hay interacciones con prendas.", "");

    renderMetricBars(el.topCategoriesList, store.categoryCounts, "Aún no hay filtros por categoría o estilo.", " clics");

    const mobileCount = visits.filter((v) => v.device === "Móvil").length;
    const pcCount = totalVisits - mobileCount;
    el.deviceBreakdown.innerHTML = `
      <span class="device-chip">Móvil: ${mobileCount}</span>
      <span class="device-chip">PC: ${pcCount}</span>
    `;

    if (!visits.length) {
      el.visitsTableBody.innerHTML = `<tr><td colspan="6" style="color:var(--ink-muted);">Sin visitas registradas todavía en este navegador.</td></tr>`;
    } else {
      el.visitsTableBody.innerHTML = visits
        .slice(0, 25)
        .map((v) => {
          const dt = v.startedAt
            ? new Date(v.startedAt).toLocaleString("es-VE", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
              })
            : v.date || "-";
          const searchesStr = Array.isArray(v.searches) && v.searches.length ? v.searches.join(", ") : "—";
          return `
            <tr>
              <td>${escapeHtml(dt)}</td>
              <td>${formatDuration(v.durationSec)}</td>
              <td>${escapeHtml(v.device || "-")}</td>
              <td>${escapeHtml(searchesStr)}</td>
              <td>${Number(v.viewedCount || 0)}</td>
              <td>${v.ordered ? "<strong>Sí</strong>" : "No"}</td>
            </tr>`;
        })
        .join("");
    }
  }

  function exportOrdersCsv() {
    const orders = loadStorageJson(ORDERS_KEY, []);
    if (!orders.length) {
      showToast("No hay pedidos para exportar");
      return;
    }
    const headers = ["ID", "Fecha", "Tipo", "Cliente", "Telefono", "Entrega", "Direccion", "Total USD", "Total Bs", "Estado", "Detalle"];
    const rows = orders.map((o) => {
      const detail = Array.isArray(o.items) && o.items.length
        ? o.items.map((i) => `${i.cantidad}x ${i.nombre} (${i.talla || ""})`).join("; ")
        : o.detalle || o.notas || "";
      return [
        o.id, o.date, o.tipo, o.cliente, o.telefono, o.entrega, o.direccion,
        Number(o.totalUsd || 0).toFixed(2), Number(o.totalBs || 0).toFixed(2), o.estado, detail
      ]
        .map((val) => `"${String(val || "").replace(/"/g, '""')}"`)
        .join(",");
    });
    downloadFile(
      `vertice-pedidos-${new Date().toISOString().slice(0, 10)}.csv`,
      "\uFEFF" + [headers.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
    showToast("CSV de pedidos descargado");
  }

  // Publicación directa a GitHub REST API
  function loadGhSettings() {
    try {
      const raw = localStorage.getItem(GH_SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.repo) el.ghRepo.value = parsed.repo;
      if (parsed.branch) el.ghBranch.value = parsed.branch;
      if (parsed.token) el.ghToken.value = parsed.token;
      el.ghRemember.checked = true;
    } catch {
      // Ignorar
    }
  }

  function saveGhSettings() {
    try {
      if (el.ghRemember.checked) {
        localStorage.setItem(
          GH_SETTINGS_KEY,
          JSON.stringify({
            repo: el.ghRepo.value.trim(),
            branch: el.ghBranch.value.trim() || "main",
            token: el.ghToken.value.trim()
          })
        );
      } else {
        localStorage.removeItem(GH_SETTINGS_KEY);
      }
    } catch {
      // Ignorar
    }
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }

  function getGitHubPublishSettings() {
    const repo = el.ghRepo.value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "");
    const branch = el.ghBranch.value.trim() || "main";
    const token = el.ghToken.value.trim();
    if (!repo || !/^[^/]+\/[^/]+$/.test(repo) || !token) {
      throw new Error("Completa Usuario/Repositorio y tu GitHub Token.");
    }
    return { repo, branch, token };
  }

  async function getGitHubError(response) {
    const data = await response.json().catch(() => ({}));
    return new Error(data.message || `Error HTTP ${response.status}`);
  }

  async function writeFileToGitHub(path, contentBase64, message, settings) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const apiUrl = `https://api.github.com/repos/${settings.repo}/contents/${encodedPath}`;
    const headers = {
      Authorization: `Bearer ${settings.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(settings.branch)}`, { headers });
    let sha;
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      throw await getGitHubError(getRes);
    }

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message,
        content: contentBase64,
        branch: settings.branch,
        sha
      })
    });
    if (!putRes.ok) throw await getGitHubError(putRes);
  }

  function setGitHubStatus(message, isError) {
    el.ghStatus.textContent = message;
    el.ghStatus.className = isError ? "gh-status error" : "gh-status";
    el.ghStatus.hidden = false;
  }

  async function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener(
        "load",
        () => {
          if (typeof reader.result !== "string") {
            reject(new Error("No se pudo leer el archivo seleccionado."));
            return;
          }
          resolve(reader.result);
        },
        { once: true }
      );
      reader.addEventListener(
        "error",
        () => reject(new Error("No se pudo leer el archivo seleccionado.")),
        { once: true }
      );
      reader.readAsDataURL(file);
    });
  }

  function validateImageFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    const mimeExtension = IMAGE_EXTENSIONS[file.type];
    const allowedExtension = ["jpg", "jpeg", "png", "webp"].includes(extension);
    const allowedMime = !file.type || Boolean(mimeExtension);
    if (!allowedExtension || !allowedMime) {
      throw new Error("Usa una imagen JPG, PNG o WebP.");
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
      throw new Error("Cada imagen debe pesar menos de 8 MB.");
    }
    const pendingSize = [...state.pendingImageUploads.values()].reduce(
      (total, pending) => total + pending.file.size,
      0
    );
    if (pendingSize + file.size > MAX_PENDING_IMAGE_SIZE) {
      throw new Error("Publica las fotos pendientes antes de agregar más; el límite es 32 MB.");
    }
    return mimeExtension || (extension === "jpeg" ? "jpg" : extension);
  }

  function createImagePath(file, extension) {
    const baseName = file.name
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "prenda";
    const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    return `img/${baseName}-${uniqueSuffix}.${extension}`;
  }

  async function uploadPendingProductImages(product) {
    const imageMap = new Map();
    const paths = [...new Set([product.imagen, ...product.imagenes])];

    for (const path of paths) {
      const pending = state.pendingImageUploads.get(path);
      if (!pending) continue;
      if (!supabaseClient || !state.catalogReady) {
        throw new Error("Inicia sesión en Supabase antes de subir fotos.");
      }

      const storagePath = path.replace(/^img\//, "products/");
      const extension = storagePath.split(".").pop().toLowerCase();
      const contentType =
        pending.file.type ||
        (extension === "jpg" || extension === "jpeg" ? "image/jpeg" : `image/${extension}`);
      const { error } = await supabaseClient.storage.from("product-images").upload(storagePath, pending.file, {
        cacheControl: "3600",
        contentType,
        upsert: true
      });
      if (error) throw error;

      const { data } = supabaseClient.storage.from("product-images").getPublicUrl(storagePath);
      imageMap.set(path, data.publicUrl);
      state.pendingImageUploads.delete(path);
    }

    return {
      ...product,
      imagen: imageMap.get(product.imagen) || product.imagen,
      imagenes: product.imagenes.map((path) => imageMap.get(path) || path)
    };
  }

  async function fileToBase64(file) {
    const dataUrl = await readFileAsDataUrl(file);
    const separator = dataUrl.indexOf(",");
    if (separator === -1) throw new Error("No se pudo convertir la foto para subirla.");
    return dataUrl.slice(separator + 1);
  }

  async function publishFileToGitHub(path, contentText) {
    try {
      const settings = getGitHubPublishSettings();
      saveGhSettings();
      setGitHubStatus(`Publicando ${path} en ${settings.repo}...`, false);
      await writeFileToGitHub(
        path,
        toBase64Utf8(contentText),
        `Actualizar ${path} desde Panel VÉRTICE`,
        settings
      );
      setGitHubStatus(`¡${path} publicado en GitHub! Pages se actualizará cuando termine el workflow.`, false);
      showToast(`${path} publicado en GitHub`);
    } catch (err) {
      setGitHubStatus(`No se pudo publicar ${path}: ${err.message}`, true);
    }
  }

  async function publishProductsToGitHub() {
    if (state.isPublishingProducts) return;
    let settings;
    try {
      settings = getGitHubPublishSettings();
    } catch (err) {
      setGitHubStatus(err.message, true);
      return;
    }

    const referencedImages = getReferencedProductImages();
    const pendingImages = [...state.pendingImageUploads.entries()];
    if (pendingImages.some(([path]) => !referencedImages.has(path))) {
      setGitHubStatus("Guarda primero la prenda que usa las fotos seleccionadas.", true);
      return;
    }

    state.isPublishingProducts = true;
    el.publishProductsGhBtn.disabled = true;
    let uploadedImages = 0;
    let productsPublished = false;
    saveGhSettings();
    try {
      for (const [path, pending] of pendingImages) {
        setGitHubStatus(`Subiendo foto ${uploadedImages + 1} de ${pendingImages.length} a ${settings.repo}...`, false);
        await writeFileToGitHub(
          path,
          await fileToBase64(pending.file),
          `Agregar imagen ${path.split("/").pop()} desde Panel VÉRTICE`,
          settings
        );
        state.pendingImageUploads.delete(path);
        uploadedImages += 1;
      }

      setGitHubStatus("Publicando productos.js...", false);
      await writeFileToGitHub(
        "productos.js",
        toBase64Utf8(buildProductsJs()),
        "Actualizar productos.js desde Panel VÉRTICE",
        settings
      );
      productsPublished = true;
      renderProductList();
      setGitHubStatus(
        `¡Catálogo publicado! ${uploadedImages} foto(s) nueva(s) y productos.js enviados a GitHub. Pages se actualizará cuando termine el workflow.`,
        false
      );
      showToast("Catálogo y fotos publicados en GitHub");
    } catch (err) {
      const partialUpload = uploadedImages
        ? ` Se subieron ${uploadedImages} foto(s), pero ${productsPublished ? "no se completó todo el proceso" : "productos.js aún no se publicó"}.`
        : "";
      setGitHubStatus(`No se pudo completar la publicación: ${err.message}.${partialUpload}`, true);
      renderProductList();
    } finally {
      state.isPublishingProducts = false;
      el.publishProductsGhBtn.disabled = false;
    }
  }

  function bindEvents() {
    el.authForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!supabaseClient) {
        showAuthError("No se pudo conectar con Supabase. Recarga la página o avisa al administrador del sitio.");
        return;
      }

      const submitButton = el.authForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      el.authError.hidden = true;
      try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: el.authEmail.value.trim(),
          password: el.authPassword.value
        });
        if (error) throw error;
        await verifyAdminAndLoad(data.user);
      } catch (error) {
        await supabaseClient.auth.signOut();
        showAuthError(error.message || "No se pudo iniciar sesión.");
      } finally {
        submitButton.disabled = false;
      }
    });

    el.lockPanelBtn.addEventListener("click", lockPanel);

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
        if (target === "analiticas") {
          renderAnalyticsDashboard();
        }
      });
    });

    // Eventos de Analíticas, Calendario y Pedidos
    el.refreshAnalyticsBtn.addEventListener("click", () => {
      renderAnalyticsDashboard();
      showToast("Datos actualizados");
    });

    el.exportOrdersCsvBtn.addEventListener("click", exportOrdersCsv);

    el.calPrevBtn.addEventListener("click", () => {
      state.calMonth -= 1;
      if (state.calMonth < 0) {
        state.calMonth = 11;
        state.calYear -= 1;
      }
      renderAnalyticsDashboard();
    });

    el.calNextBtn.addEventListener("click", () => {
      state.calMonth += 1;
      if (state.calMonth > 11) {
        state.calMonth = 0;
        state.calYear += 1;
      }
      renderAnalyticsDashboard();
    });

    el.calTodayBtn.addEventListener("click", () => {
      const today = new Date();
      state.calYear = today.getFullYear();
      state.calMonth = today.getMonth();
      state.selectedOrderDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(today.getDate()).padStart(2, "0")}`;
      renderAnalyticsDashboard();
    });

    el.calAllDaysBtn.addEventListener("click", () => {
      state.selectedOrderDate = "";
      renderAnalyticsDashboard();
    });

    el.calendarDays.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cal-date]");
      if (!btn) return;
      const clickedDate = btn.dataset.calDate;
      state.selectedOrderDate = state.selectedOrderDate === clickedDate ? "" : clickedDate;
      renderAnalyticsDashboard();
    });

    el.toggleManualOrderBtn.addEventListener("click", () => {
      el.manualOrderForm.hidden = !el.manualOrderForm.hidden;
      if (!el.manualOrderForm.hidden && !el.mFecha.value) {
        const d = new Date();
        el.mFecha.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
      }
    });

    el.cancelManualOrderBtn.addEventListener("click", () => {
      el.manualOrderForm.hidden = true;
      el.manualOrderForm.reset();
    });

    el.manualOrderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const cliente = el.mCliente.value.trim();
      const fecha = el.mFecha.value;
      const totalUsd = Number(el.mTotalUsd.value);
      if (!cliente || !fecha || Number.isNaN(totalUsd)) {
        showToast("Completa cliente, fecha y monto USD");
        return;
      }
      const orders = loadStorageJson(ORDERS_KEY, []);
      orders.unshift({
        id: `PED-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
        date: fecha,
        tipo: "Manual",
        cliente,
        telefono: "",
        entrega: el.mEntrega.value.trim(),
        direccion: "",
        detalle: el.mDetalle.value.trim(),
        items: [],
        totalUsd,
        totalBs: totalUsd * (Number(state.config.tasaBs) || 0),
        estado: "Confirmado"
      });
      saveStorageJson(ORDERS_KEY, orders);
      el.manualOrderForm.reset();
      el.manualOrderForm.hidden = true;
      renderAnalyticsDashboard();
      showToast("Pedido registrado en el calendario");
    });

    el.ordersList.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-order-status]");
      if (!sel) return;
      const orders = loadStorageJson(ORDERS_KEY, []);
      const idx = orders.findIndex((o) => o.id === sel.dataset.orderStatus);
      if (idx !== -1) {
        orders[idx].estado = sel.value;
        saveStorageJson(ORDERS_KEY, orders);
        renderAnalyticsDashboard();
        showToast(`Estado actualizado a ${sel.value}`);
      }
    });

    el.ordersList.addEventListener("click", (e) => {
      const delBtn = e.target.closest("[data-delete-order]");
      if (!delBtn) return;
      if (!confirm("¿Eliminar este registro de pedido?")) return;
      const orders = loadStorageJson(ORDERS_KEY, []).filter((o) => o.id !== delBtn.dataset.deleteOrder);
      saveStorageJson(ORDERS_KEY, orders);
      renderAnalyticsDashboard();
      showToast("Pedido eliminado");
    });

    el.clearAnalyticsBtn.addEventListener("click", () => {
      if (!confirm("¿Reiniciar los contadores de visitas y búsquedas? (Los pedidos se conservan)")) return;
      localStorage.removeItem(ANALYTICS_KEY);
      renderAnalyticsDashboard();
      showToast("Métricas reiniciadas");
    });

    // Herramientas en lote
    el.applyBulkPriceBtn.addEventListener("click", () => {
      const price = Number(el.bulkPriceInput.value);
      if (Number.isNaN(price) || price <= 0) {
        showToast("Escribe un precio válido mayor a 0");
        return;
      }
      if (!confirm(`¿Cambiar el precio de las ${state.products.length} prendas a $${price.toFixed(2)}?`)) {
        return;
      }
      state.products.forEach((p) => {
        p.precio = price;
      });
      saveDraft();
      renderStats();
      renderProductList();
      showToast(`Precio actualizado a $${price.toFixed(2)} en todas`);
    });

    el.showAllBtn.addEventListener("click", () => {
      state.products.forEach((p) => {
        p.oculto = false;
      });
      saveDraft();
      renderStats();
      renderProductList();
      showToast("Todas las prendas están visibles");
    });

    el.exportJsonBtn.addEventListener("click", () => {
      downloadFile(
        `vertice-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(state.products, null, 2),
        "application/json;charset=utf-8"
      );
      showToast("Respaldo JSON descargado");
    });

    el.importJsonInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        let parsed;
        try {
          parsed = JSON.parse(String(reader.result));
          if (!Array.isArray(parsed)) throw new Error("Formato inválido");
        } catch {
          showToast("El archivo JSON no es válido");
          return;
        }

        state.products = parsed;
        prunePendingImageUploads();
        renderStats();
        renderProductList();
        await saveDraft();
        if (el.catalogStatus.classList.contains("error")) {
          showToast("No se pudo guardar el respaldo importado en Supabase.");
          return;
        }
        showToast(`Importadas ${parsed.length} prendas`);
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    // Fotos elegidas se guardan en memoria hasta publicar la prenda.
    el.pImagenFile.addEventListener("change", async (e) => {
      const input = e.currentTarget;
      const file = input.files?.[0];
      if (!file) return;
      try {
        const extension = validateImageFile(file);
        const previewDataUrl = await readFileAsDataUrl(file);
        const path = createImagePath(file, extension);
        state.pendingImageUploads.set(path, { file, previewDataUrl });
        el.pImagen.value = path;
        state.previewDataUrl = previewDataUrl;
        renderLivePreview();
        showToast("Foto lista. Guarda la prenda para subirla a Supabase.");
      } catch (err) {
        showToast(err.message);
      } finally {
        input.value = "";
      }
    });

    el.pImagenesFiles.addEventListener("change", (e) => {
      const input = e.currentTarget;
      const files = [...(input.files || [])];
      const paths = [];
      const errors = [];
      files.forEach((file) => {
        try {
          const extension = validateImageFile(file);
          const path = createImagePath(file, extension);
          state.pendingImageUploads.set(path, { file, previewDataUrl: "" });
          paths.push(path);
        } catch (err) {
          errors.push(err.message);
        }
      });

      if (paths.length) {
        const existingPaths = el.pImagenesExtra.value
          .split(/\r?\n/)
          .map((path) => path.trim())
          .filter(Boolean);
        el.pImagenesExtra.value = [...existingPaths, ...paths].join("\n");
      }
      input.value = "";
      if (errors.length) {
        showToast(paths.length ? `Se añadieron ${paths.length} foto(s). ${errors[0]}` : errors[0]);
      } else if (paths.length) {
        showToast(`${paths.length} foto(s) lista(s). Guarda la prenda para subirlas a Supabase.`);
      }
    });

    el.pImagen.addEventListener("input", () => {
      state.previewDataUrl = "";
      renderLivePreview();
    });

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

    // Filtros lista
    el.adminStatusFilter.addEventListener("change", (e) => {
      state.statusFilter = e.target.value;
      renderProductList();
    });

    el.adminSearchInput.addEventListener("input", (e) => {
      state.filter = e.target.value;
      renderProductList();
    });

    // Acciones por prenda
    el.adminProductList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const idx = state.products.findIndex((p) => p.id === id);
      if (idx === -1) return;

      if (action === "up" && idx > 0) {
        [state.products[idx - 1], state.products[idx]] = [state.products[idx], state.products[idx - 1]];
        saveDraft();
        renderProductList();
      } else if (action === "down" && idx < state.products.length - 1) {
        [state.products[idx + 1], state.products[idx]] = [state.products[idx], state.products[idx + 1]];
        saveDraft();
        renderProductList();
      } else if (action === "edit") {
        loadProductIntoForm(state.products[idx]);
      } else if (action === "hide") {
        state.products[idx].oculto = !state.products[idx].oculto;
        saveDraft();
        renderStats();
        renderProductList();
        showToast(state.products[idx].oculto ? "Prenda ocultada del catálogo" : "Prenda visible en catálogo");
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
        if (confirm(`¿Eliminar definitivamente "${state.products[idx].nombre}"?`)) {
          state.products.splice(idx, 1);
          prunePendingImageUploads();
          if (state.editingId === id) resetForm();
          saveDraft();
          renderStats();
          renderProductList();
          showToast("Prenda eliminada");
        }
      }
    });

    // Exportar productos.js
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
      if (confirm("¿Descartar los cambios locales del panel y recargar productos.js actual?")) {
        localStorage.removeItem(DRAFT_KEY);
        state.products = Array.isArray(window.PRODUCTOS) ? JSON.parse(JSON.stringify(window.PRODUCTOS)) : [];
        prunePendingImageUploads();
        resetForm();
        renderStats();
        renderProductList();
        showToast("Lista restaurada");
      }
    });

    // Exportar config.js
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

    // Publicación directa GitHub
    el.publishProductsGhBtn.addEventListener("click", publishProductsToGitHub);
    el.publishConfigGhBtn.addEventListener("click", () => {
      publishFileToGitHub("config.js", buildConfigJs());
    });
  }

  fillConfigForm();
  resetForm();
  renderStats();
  renderProductList();
  renderAnalyticsDashboard();
  bindEvents();
  checkInitialAuth();
})();
