/**
 * VÉRTICE — Lógica del catálogo, carrito, tasa BCV en vivo y pedidos por WhatsApp.
 * Catálogo estático con productos sincronizados desde Supabase.
 */
(function () {
  "use strict";

  const config = Object.assign(
    {
      nombre: "VÉRTICE",
      subtitulo: "Ropa a tu estilo · Diseños únicos",
      anuncio: "Prendas para todos los estilos · Pedidos por WhatsApp",
      whatsapp: "584248188581",
      whatsappVisible: "+58 424 818 8581",
      instagram: "@vertice",
      instagramUrl: "https://instagram.com/",
      direccion: "Cumaná, Edo. Sucre, Venezuela",
      horario: "Lun a Sáb · Atención por WhatsApp",
      moneda: "USD",
      simboloMoneda: "$",
      mostrarBs: true,
      usarTasaBcvAutomatica: true,
      tasaBs: 948.97,
      tasaBsFecha: "",
      envioGratisDesde: 0,
      mensajeIntro: "¡Hola VÉRTICE! Quiero pedir estas prendas:"
    },
    window.TIENDA_CONFIG || {}
  );

  let allProducts = Array.isArray(window.PRODUCTOS) ? window.PRODUCTOS : [];
  let products = allProducts.filter((p) => !p.oculto);
  const supabaseConfig = window.SUPABASE_CONFIG || {};
  const supabaseClient =
    window.supabase && supabaseConfig.url && supabaseConfig.publishableKey
      ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.publishableKey)
      : null;
  const STORAGE_KEY = "vertice_carrito_v1";
  const BCV_CACHE_KEY = "vertice_bcv_cache_v1";
  const ANALYTICS_KEY = "vertice_analytics_v1";
  const ORDERS_KEY = "vertice_orders_v1";
  const VIEWER_ID_KEY = "vertice_viewer_id_v1";
  let productViewCounts = {};

  const PLACEHOLDER_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 848" fill="none">
        <rect width="600" height="848" fill="#ECEEF3"/>
        <path d="M225 260c0-20 18-35 75-35s75 15 75 35l48 52-40 44-24-22v256H241V334l-24 22-40-44 48-52Z" fill="#D5D9E4" stroke="#9AA1B2" stroke-width="6" stroke-linejoin="round"/>
        <text x="300" y="690" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="700" fill="#707585">VÉRTICE</text>
      </svg>`
    );

  // Estado
  const cachedBcv = loadBcvCache();
  const state = {
    category: "Todas",
    search: "",
    sort: "destacados",
    cart: loadCart(),
    activeProduct: null,
    selectedSize: "",
    selectedColor: "",
    selectedQty: 1,
    drawerView: "cart", // "cart" | "checkout" | "success"
    lastOrderMessage: "",
    lastOrderUrl: "",
    tasaBs: cachedBcv?.rate || Number(config.tasaBs) || 0,
    tasaFecha: cachedBcv?.date || config.tasaBsFecha || "",
    tasaEstado: cachedBcv ? "En caché (verificando...)" : "Tasa BCV de referencia"
  };

  // Elementos DOM
  const el = {
    announcementText: document.getElementById("announcementText"),
    bcvTopPill: document.getElementById("bcvTopPill"),
    bcvTopText: document.getElementById("bcvTopText"),
    bcvCompactBtn: document.getElementById("bcvCompactBtn"),
    bcvCompactText: document.getElementById("bcvCompactText"),
    customPromoStrip: document.getElementById("customPromoStrip"),
    customPromoTitle: document.getElementById("customPromoTitle"),
    customPromoText: document.getElementById("customPromoText"),
    customOrderWhatsAppBtn: document.getElementById("customOrderWhatsAppBtn"),

    brandName: document.getElementById("brandName"),
    brandSub: document.getElementById("brandSub"),
    heroLocation: document.getElementById("heroLocation"),
    heroSchedule: document.getElementById("heroSchedule"),
    heroMeta: document.getElementById("heroMeta"),
    footerBrandSub: document.getElementById("footerBrandSub"),
    footerRateNote: document.getElementById("footerRateNote"),
    footerAddress: document.getElementById("footerAddress"),
    footerSchedule: document.getElementById("footerSchedule"),
    footerWhatsAppLink: document.getElementById("footerWhatsAppLink"),
    footerInstagramLink: document.getElementById("footerInstagramLink"),
    footerCopyright: document.getElementById("footerCopyright"),
    whatsappFab: document.getElementById("whatsappFab"),

    searchToggleBtn: document.getElementById("searchToggleBtn"),
    searchDrawer: document.getElementById("searchDrawer"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    inlineSearchInput: document.getElementById("inlineSearchInput"),

    categoryPills: document.getElementById("categoryPills"),
    sortSelect: document.getElementById("sortSelect"),
    productCount: document.getElementById("productCount"),
    productGrid: document.getElementById("productGrid"),
    emptyState: document.getElementById("emptyState"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),

    productModalBackdrop: document.getElementById("productModalBackdrop"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalMainImg: document.getElementById("modalMainImg"),
    modalBadge: document.getElementById("modalBadge"),
    modalThumbs: document.getElementById("modalThumbs"),
    modalCategory: document.getElementById("modalCategory"),
    modalTitle: document.getElementById("modalTitle"),
    modalPrice: document.getElementById("modalPrice"),
    modalPriceOld: document.getElementById("modalPriceOld"),
    modalPriceBs: document.getElementById("modalPriceBs"),
    modalDesc: document.getElementById("modalDesc"),
    modalColorGroup: document.getElementById("modalColorGroup"),
    modalSelectedColorName: document.getElementById("modalSelectedColorName"),
    modalColorOptions: document.getElementById("modalColorOptions"),
    modalSizeGroup: document.getElementById("modalSizeGroup"),
    modalSelectedSize: document.getElementById("modalSelectedSize"),
    modalSizeOptions: document.getElementById("modalSizeOptions"),
    modalQtyMinus: document.getElementById("modalQtyMinus"),
    modalQtyVal: document.getElementById("modalQtyVal"),
    modalQtyPlus: document.getElementById("modalQtyPlus"),
    modalAddBtn: document.getElementById("modalAddBtn"),
    modalStockNote: document.getElementById("modalStockNote"),

    cartOpenBtn: document.getElementById("cartOpenBtn"),
    cartBadge: document.getElementById("cartBadge"),
    cartBackdrop: document.getElementById("cartBackdrop"),
    cartCloseBtn: document.getElementById("cartCloseBtn"),
    cartBackBtn: document.getElementById("cartBackBtn"),
    cartDrawerTitle: document.getElementById("cartDrawerTitle"),
    shippingProgress: document.getElementById("shippingProgress"),
    shippingProgressText: document.getElementById("shippingProgressText"),
    shippingProgressFill: document.getElementById("shippingProgressFill"),
    cartItemsView: document.getElementById("cartItemsView"),
    cartEmpty: document.getElementById("cartEmpty"),
    cartBrowseBtn: document.getElementById("cartBrowseBtn"),
    cartList: document.getElementById("cartList"),
    checkoutForm: document.getElementById("checkoutForm"),
    checkoutSuccess: document.getElementById("checkoutSuccess"),
    cartFooter: document.getElementById("cartFooter"),
    cartItemCountText: document.getElementById("cartItemCountText"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    cartBsRow: document.getElementById("cartBsRow"),
    cartBsLabel: document.getElementById("cartBsLabel"),
    cartSubtotalBs: document.getElementById("cartSubtotalBs"),
    goToCheckoutBtn: document.getElementById("goToCheckoutBtn"),
    sendWhatsAppBtn: document.getElementById("sendWhatsAppBtn"),
    clearCartBtn: document.getElementById("clearCartBtn"),

    customerName: document.getElementById("customerName"),
    customerPhone: document.getElementById("customerPhone"),
    addressFieldGroup: document.getElementById("addressFieldGroup"),
    customerAddress: document.getElementById("customerAddress"),
    orderNotes: document.getElementById("orderNotes"),
    nameError: document.getElementById("nameError"),
    addressError: document.getElementById("addressError"),
    whatsappPreviewText: document.getElementById("whatsappPreviewText"),
    reopenWhatsAppLink: document.getElementById("reopenWhatsAppLink"),
    copyOrderBtn: document.getElementById("copyOrderBtn"),
    clearAfterOrderBtn: document.getElementById("clearAfterOrderBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  // Utilidades
  function formatMoney(amount) {
    const num = Number(amount) || 0;
    return `${config.simboloMoneda}${num.toFixed(2)}`;
  }

  function formatRate(val) {
    return (Number(val) || 0).toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatBs(amountUsd) {
    const bs = (Number(amountUsd) || 0) * (Number(state.tasaBs) || 0);
    return `Bs. ${formatRate(bs)}`;
  }

  function formatDateEs(rawDate) {
    if (!rawDate) return "";
    try {
      const iso = String(rawDate);
      const dateObj = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
      if (Number.isNaN(dateObj.getTime())) return iso;
      return dateObj.toLocaleDateString("es-VE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
    } catch {
      return String(rawDate);
    }
  }

  function canShowBs() {
    return Boolean(config.mostrarBs && Number(state.tasaBs) > 0);
  }

  function sanitizePhone(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignorar
    }
  }

  function loadBcvCache() {
    try {
      const raw = localStorage.getItem(BCV_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Number(parsed.rate) > 0) return parsed;
    } catch {
      // Ignorar
    }
    return null;
  }

  function saveBcvCache(rate, date) {
    try {
      localStorage.setItem(
        BCV_CACHE_KEY,
        JSON.stringify({ rate: Number(rate), date: date || "", savedAt: Date.now() })
      );
    } catch {
      // Ignorar
    }
  }

  async function fetchJsonWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function updateBcvUI() {
    if (!canShowBs()) {
      el.bcvTopPill.hidden = true;
      el.bcvCompactBtn.hidden = true;
      el.footerRateNote.hidden = true;
      return;
    }

    const rateText = formatRate(state.tasaBs);
    const dateLabel = formatDateEs(state.tasaFecha);

    el.bcvTopPill.hidden = false;
    el.bcvTopText.textContent = `BCV: Bs. ${rateText}`;

    el.bcvCompactBtn.hidden = false;
    el.bcvCompactText.textContent = `BCV: Bs. ${rateText}`;

    el.footerRateNote.hidden = false;
    el.footerRateNote.textContent = dateLabel
      ? `Tasa BCV: 1 USD = Bs. ${rateText} (${dateLabel})`
      : `Tasa BCV: 1 USD = Bs. ${rateText}`;

    if (el.cartBsLabel) {
      el.cartBsLabel.textContent = `Total BCV (Bs. ${rateText})`;
    }
  }

  async function fetchLiveBcvRate(manual) {
    if (!config.mostrarBs || config.usarTasaBcvAutomatica === false) {
      state.tasaBs = Number(config.tasaBs) || 0;
      state.tasaFecha = config.tasaBsFecha || "";
      state.tasaEstado = "Tasa fijada manualmente";
      updateBcvUI();
      return;
    }

    if (el.bcvCompactBtn) el.bcvCompactBtn.classList.add("loading");

    let newRate = 0;
    let newDate = "";
    let sourceLabel = "";

    // Fuente 1: DolarApi Venezuela (BCV oficial, CORS abierto)
    try {
      const data = await fetchJsonWithTimeout("https://ve.dolarapi.com/v1/dolares/oficial", 5500);
      if (data && Number(data.promedio) > 0) {
        newRate = Number(data.promedio);
        newDate = data.fechaActualizacion || "";
        sourceLabel = "Tasa oficial BCV del día";
      }
    } catch {
      // Continuar con respaldo
    }

    // Fuente 2: DolarVZLA CDN (BCV oficial, CORS abierto)
    if (!newRate) {
      try {
        const data = await fetchJsonWithTimeout("https://rates.dolarvzla.com/bcv/current.json", 5500);
        if (data && data.current && Number(data.current.usd) > 0) {
          newRate = Number(data.current.usd);
          newDate = data.current.date || "";
          sourceLabel = "Tasa oficial BCV del día";
        }
      } catch {
        // Usar respaldo local
      }
    }

    if (newRate > 0) {
      state.tasaBs = newRate;
      state.tasaFecha = newDate;
      state.tasaEstado = sourceLabel;
      saveBcvCache(newRate, newDate);
      if (manual) showToast(`Tasa BCV actualizada: Bs. ${formatRate(newRate)}`);
    } else {
      state.tasaEstado = cachedBcv
        ? "Última tasa BCV guardada"
        : "Tasa BCV de referencia";
      if (manual) showToast("No se pudo conectar al BCV; usando tasa guardada");
    }

    if (el.bcvCompactBtn) el.bcvCompactBtn.classList.remove("loading");

    updateBcvUI();
    renderProducts();
    renderCart();
    if (state.activeProduct && !el.productModalBackdrop.hidden) {
      el.modalPriceBs.textContent = `Aprox. BCV: ${formatBs(state.activeProduct.precio)}`;
    }
    if (state.drawerView === "checkout") {
      updateMessagePreview();
    }
  }

  function getBadgeClass(label, available) {
    if (!available) return "agotado";
    const lower = String(label || "").toLowerCase();
    if (lower.includes("oferta") || lower.includes("desc") || lower.includes("sale")) return "oferta";
    if (lower.includes("nuevo") || lower.includes("new")) return "nuevo";
    return "";
  }

  function applyConfig() {
    document.title = `${config.nombre} | Ropa y diseños para tu estilo`;
    el.brandName.textContent = config.nombre;
    el.brandSub.textContent = config.subtitulo;
    el.announcementText.textContent = config.anuncio || "";

    el.heroLocation.textContent = config.direccion;
    el.heroSchedule.textContent = config.horario;
    el.heroMeta.hidden = !config.direccion && !config.horario;

    el.footerBrandSub.textContent = config.subtitulo;
    el.footerAddress.textContent = config.direccion;
    el.footerAddress.hidden = !config.direccion;
    el.footerSchedule.textContent = config.horario;
    el.footerSchedule.hidden = !config.horario;

    const cleanPhone = sanitizePhone(config.whatsapp);
    const generalWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      `¡Hola ${config.nombre}! Quiero consultar disponibilidad de prendas.`
    )}`;
    el.footerWhatsAppLink.href = generalWaUrl;
    el.footerWhatsAppLink.textContent = `WhatsApp ${config.whatsappVisible || ""}`.trim();
    el.whatsappFab.href = generalWaUrl;

    // Banner de prendas personalizadas
    if (el.customPromoStrip) {
      el.customPromoStrip.hidden = config.personalizadoActivo === false;
      if (config.personalizadoTitulo) el.customPromoTitle.textContent = config.personalizadoTitulo;
      if (config.personalizadoTexto) el.customPromoText.textContent = config.personalizadoTexto;
      const customMsg =
        `¡Hola ${config.nombre}! Quiero cotizar una prenda a mi estilo:\n` +
        `• Tipo de prenda:\n` +
        `• Diseño:\n` +
        `• Color y material:\n` +
        `• Talla:\n` +
        `• Cantidad:`;
      el.customOrderWhatsAppBtn.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customMsg)}`;
    }

    const cleanIgUrl = String(config.instagramUrl || "").trim();
    const hasValidIg = Boolean(config.instagram && cleanIgUrl && cleanIgUrl !== "https://instagram.com/");
    el.footerInstagramLink.href = cleanIgUrl || "#";
    el.footerInstagramLink.textContent = config.instagram || "Instagram";
    el.footerInstagramLink.parentElement.hidden = !hasValidIg;

    const year = new Date().getFullYear();
    el.footerCopyright.textContent = `© ${year} ${config.nombre}. Todos los derechos reservados.`;

    updateBcvUI();
  }

  // Categorías y estilos disponibles
  function renderCategories() {
    const uniqueCats = ["Todas"];
    products.forEach((p) => {
      if (p.categoria && !uniqueCats.includes(p.categoria)) {
        uniqueCats.push(p.categoria);
      }
    });

    el.categoryPills.innerHTML = uniqueCats
      .map(
        (cat) => `
        <button
          type="button"
          role="tab"
          aria-selected="${state.category === cat}"
          class="pill-btn ${state.category === cat ? "active" : ""}"
          data-category="${escapeHtml(cat)}"
        >
          ${escapeHtml(cat)}
        </button>`
      )
      .join("");
  }

  function renderHeroShowcase() {
    const visibleProducts = allProducts.filter((product) => !product.oculto);
    const ranked = visibleProducts
      .map((product, index) => ({
        product,
        views: Number(productViewCounts[product.id]) || 0,
        index
      }))
      .sort((a, b) => b.views - a.views || a.index - b.index);
    const visited = ranked.filter((item) => item.views > 0).slice(0, 2);
    const fallbackPopular = visibleProducts.filter(
      (product) => product.destacado || product.etiqueta === "Top Ventas"
    );
    const popular = [...visited.map((item) => item.product), ...fallbackPopular, ...visibleProducts]
      .filter((product, index, list) => list.findIndex((item) => item.id === product.id) === index)
      .slice(0, 2);
    const popularIds = new Set(popular.map((product) => product.id));
    const newest = visibleProducts.find((product) => !popularIds.has(product.id)) || visibleProducts[0];
    const slots = [
      { element: document.querySelector('[data-showcase-slot="popular-one"]'), product: popular[0] },
      { element: document.querySelector('[data-showcase-slot="popular-two"]'), product: popular[1] },
      { element: document.querySelector('[data-showcase-slot="newest"]'), product: newest }
    ];

    slots.forEach(({ element, product }, index) => {
      if (!element) return;
      element.hidden = !product;
      if (!product) return;

      const image = element.querySelector(".showcase-product-image");
      const label = element.querySelector("[data-showcase-label]");
      const name = element.querySelector("[data-showcase-name]");
      const isRecentlyViewed = visited.some((item) => item.product.id === product.id);

      image.src = product.imagen || PLACEHOLDER_SVG;
      image.alt = product.nombre || "Prenda VÉRTICE";
      image.addEventListener("error", () => (image.src = PLACEHOLDER_SVG), { once: true });
      label.textContent =
        index === 2
          ? "03 · RECIENTE"
          : `${String(index + 1).padStart(2, "0")} · ${isRecentlyViewed ? "MÁS VISTA" : "TOP VENTAS"}`;
      name.textContent = product.nombre || "VÉRTICE";
      element.setAttribute("aria-label", `${label.textContent}: ${product.nombre || "Prenda VÉRTICE"}`);
    });
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchCat = state.category === "Todas" || p.categoria === state.category;
      if (!matchCat) return false;
      if (!q) return true;
      const colorText = Array.isArray(p.colores)
        ? p.colores.map((c) => c.nombre).join(" ")
        : "";
      const haystack = `${p.nombre} ${p.categoria} ${p.descripcion || ""} ${p.etiqueta || ""} ${colorText}`.toLowerCase();
      return haystack.includes(q);
    });

    if (state.sort === "precio-asc") {
      list = list.slice().sort((a, b) => Number(a.precio) - Number(b.precio));
    } else if (state.sort === "precio-desc") {
      list = list.slice().sort((a, b) => Number(b.precio) - Number(a.precio));
    } else if (state.sort === "nombre") {
      list = list.slice().sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
    } else {
      list = list.slice().sort((a, b) => {
        if (Boolean(b.destacado) !== Boolean(a.destacado)) return b.destacado ? 1 : -1;
        return Number(b.disponible !== false) - Number(a.disponible !== false);
      });
    }

    return list;
  }

  function renderProducts() {
    const list = getFilteredProducts();
    const total = list.length;
    el.productCount.textContent = `${total} ${total === 1 ? "modelo" : "modelos"}`;

    if (total === 0) {
      el.productGrid.innerHTML = "";
      el.emptyState.hidden = false;
      return;
    }

    el.emptyState.hidden = true;
    el.productGrid.innerHTML = list
      .map((p, idx) => {
        const available = p.disponible !== false;
        const badgeText = !available ? "Agotado" : p.etiqueta || "";
        const badgeClass = getBadgeClass(badgeText, available);
        const delayMs = Math.min(idx * 45, 360);
        const colorsHtml = Array.isArray(p.colores) && p.colores.length
          ? `<div class="product-swatches" aria-label="Color base">
              ${p.colores
                .slice(0, 4)
                .map(
                  (c) =>
                    `<span class="swatch-dot" style="background:${escapeHtml(c.hex || "#ccc")}" title="${escapeHtml(c.nombre)}"></span>`
                )
                .join("")}
              <span>${escapeHtml(p.colores.map((c) => c.nombre).join(" / "))}</span>
            </div>`
          : "";
        const oldPriceHtml =
          p.precioAnterior && Number(p.precioAnterior) > Number(p.precio)
            ? `<span class="price-old">${formatMoney(p.precioAnterior)}</span>`
            : "";
        const bsHtml = canShowBs()
          ? `<span class="price-bs">${formatBs(p.precio)} <small>(BCV)</small></span>`
          : "";

        return `
          <article class="product-card" style="animation-delay:${delayMs}ms" data-product-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Ver detalles de ${escapeHtml(p.nombre)}">
            <div class="product-media">
              <img src="${escapeHtml(p.imagen || PLACEHOLDER_SVG)}" alt="${escapeHtml(p.nombre)}" loading="lazy" />
              ${badgeText ? `<span class="product-badge ${badgeClass}">${escapeHtml(badgeText)}</span>` : ""}
            </div>
            <div class="product-body">
              <span class="product-category">${escapeHtml(p.categoria || "VÉRTICE")}</span>
              <h3 class="product-title">${escapeHtml(p.nombre)}</h3>
              ${colorsHtml}
              <div class="product-footer">
                <div class="price-block">
                  <span class="price-current">${formatMoney(p.precio)}</span>
                  ${oldPriceHtml}
                  ${bsHtml}
                </div>
                <button type="button" class="card-cta" data-open-modal="${escapeHtml(p.id)}" ${!available ? "disabled" : ""}>
                  ${available ? "Elegir talla" : "Agotado"}
                </button>
              </div>
            </div>
          </article>`;
      })
      .join("");

    el.productGrid.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => (img.src = PLACEHOLDER_SVG), { once: true });
    });
  }

  // Modal
  function openProductModal(productId) {
    const product = products.find((p) => String(p.id) === String(productId));
    if (!product) return;

    state.activeProduct = product;
    state.selectedQty = 1;
    state.selectedSize = Array.isArray(product.tallas) && product.tallas.length ? product.tallas[0] : "";
    state.selectedColor =
      Array.isArray(product.colores) && product.colores.length ? product.colores[0].nombre : "";

    const gallery =
      Array.isArray(product.imagenes) && product.imagenes.length
        ? product.imagenes
        : [product.imagen || PLACEHOLDER_SVG];

    el.modalMainImg.src = gallery[0] || PLACEHOLDER_SVG;
    el.modalMainImg.alt = product.nombre;
    el.modalMainImg.onerror = () => (el.modalMainImg.src = PLACEHOLDER_SVG);

    if (gallery.length > 1) {
      el.modalThumbs.hidden = false;
      el.modalThumbs.innerHTML = gallery
        .map(
          (src, idx) => `
          <button type="button" class="modal-thumb ${idx === 0 ? "active" : ""}" data-thumb-src="${escapeHtml(src)}" aria-label="Ver imagen ${idx + 1}">
            <img src="${escapeHtml(src)}" alt="" />
          </button>`
        )
        .join("");
      el.modalThumbs.querySelectorAll("img").forEach((img) => {
        img.addEventListener("error", () => (img.src = PLACEHOLDER_SVG), { once: true });
      });
    } else {
      el.modalThumbs.hidden = true;
      el.modalThumbs.innerHTML = "";
    }

    const available = product.disponible !== false;
    const badgeText = !available ? "Agotado" : product.etiqueta || "";
    el.modalBadge.textContent = badgeText;
    el.modalBadge.className = `product-badge ${getBadgeClass(badgeText, available)}`;
    el.modalBadge.hidden = !badgeText;

    el.modalCategory.textContent = product.categoria || "VÉRTICE";
    el.modalTitle.textContent = product.nombre;
    el.modalPrice.textContent = formatMoney(product.precio);

    if (product.precioAnterior && Number(product.precioAnterior) > Number(product.precio)) {
      el.modalPriceOld.textContent = formatMoney(product.precioAnterior);
      el.modalPriceOld.hidden = false;
    } else {
      el.modalPriceOld.hidden = true;
    }

    if (canShowBs()) {
      el.modalPriceBs.textContent = `Aprox. BCV: ${formatBs(product.precio)}`;
      el.modalPriceBs.hidden = false;
    } else {
      el.modalPriceBs.hidden = true;
    }

    el.modalDesc.textContent = product.descripcion || "";

    if (Array.isArray(product.colores) && product.colores.length) {
      el.modalColorGroup.hidden = false;
      el.modalSelectedColorName.textContent = state.selectedColor;
      el.modalColorOptions.innerHTML = product.colores
        .map(
          (c) => `
          <button
            type="button"
            class="color-btn ${c.nombre === state.selectedColor ? "active" : ""}"
            data-color-name="${escapeHtml(c.nombre)}"
          >
            <span class="swatch-dot" style="background:${escapeHtml(c.hex || "#ccc")}"></span>
            <span>${escapeHtml(c.nombre)}</span>
          </button>`
        )
        .join("");
    } else {
      el.modalColorGroup.hidden = true;
    }

    if (Array.isArray(product.tallas) && product.tallas.length) {
      el.modalSizeGroup.hidden = false;
      el.modalSelectedSize.textContent = state.selectedSize;
      el.modalSizeOptions.innerHTML = product.tallas
        .map(
          (size) => `
          <button
            type="button"
            class="size-btn ${size === state.selectedSize ? "active" : ""}"
            data-size="${escapeHtml(size)}"
          >
            ${escapeHtml(size)}
          </button>`
        )
        .join("");
    } else {
      el.modalSizeGroup.hidden = true;
    }

    el.modalQtyVal.textContent = String(state.selectedQty);
    el.modalAddBtn.disabled = !available;
    el.modalAddBtn.textContent = available ? "Agregar al carrito" : "Agotado por ahora";
    el.modalStockNote.hidden = available;
    if (!available) {
      el.modalStockNote.textContent = "Este diseño no está disponible actualmente. Consúltanos por WhatsApp.";
    }

    el.productModalBackdrop.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeProductModal() {
    el.productModalBackdrop.hidden = true;
    state.activeProduct = null;
    if (el.cartBackdrop.hidden) {
      document.body.classList.remove("no-scroll");
    }
  }

  // Carrito
  function getCartCount() {
    return state.cart.reduce((sum, item) => sum + item.cantidad, 0);
  }

  function getCartSubtotal() {
    return state.cart.reduce((sum, item) => sum + Number(item.precio) * item.cantidad, 0);
  }

  function addToCart(product, talla, color, cantidad) {
    const key = `${product.id}__${talla || "unica"}__${color || "unico"}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.cantidad += cantidad;
    } else {
      state.cart.push({
        key,
        id: product.id,
        nombre: product.nombre,
        precio: Number(product.precio),
        imagen: product.imagen || PLACEHOLDER_SVG,
        talla: talla || "",
        color: color || "",
        cantidad
      });
    }
    saveCart();
    updateCartBadge(true);
    renderCart();
    showToast(`Agregado: ${product.nombre}`);
  }

  function updateCartItemQty(key, delta) {
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    state.cart[idx].cantidad += delta;
    if (state.cart[idx].cantidad <= 0) {
      state.cart.splice(idx, 1);
    }
    saveCart();
    updateCartBadge(false);
    renderCart();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveCart();
    updateCartBadge(false);
    renderCart();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    updateCartBadge(false);
    state.drawerView = "cart";
    renderCart();
  }

  function updateCartBadge(animate) {
    const count = getCartCount();
    el.cartBadge.textContent = String(count);
    if (animate) {
      el.cartBadge.classList.remove("bump");
      void el.cartBadge.offsetWidth;
      el.cartBadge.classList.add("bump");
    }
  }

  function setDrawerView(view) {
    state.drawerView = view;
    el.cartItemsView.hidden = view !== "cart";
    el.checkoutForm.hidden = view !== "checkout";
    el.checkoutSuccess.hidden = view !== "success";
    el.cartBackBtn.hidden = view !== "checkout";

    if (view === "cart") {
      el.cartDrawerTitle.textContent = "Tu carrito";
      el.goToCheckoutBtn.hidden = false;
      el.sendWhatsAppBtn.hidden = true;
      el.clearCartBtn.hidden = false;
    } else if (view === "checkout") {
      el.cartDrawerTitle.textContent = "Finalizar pedido";
      el.goToCheckoutBtn.hidden = true;
      el.sendWhatsAppBtn.hidden = false;
      el.clearCartBtn.hidden = true;
      updateMessagePreview();
    } else {
      el.cartDrawerTitle.textContent = "¡Pedido generado!";
    }

    el.cartFooter.hidden = view === "success" || state.cart.length === 0;
  }

  function renderCart() {
    const count = getCartCount();
    const subtotal = getCartSubtotal();

    const freeMin = Number(config.envioGratisDesde) || 0;
    if (freeMin > 0 && count > 0 && state.drawerView === "cart") {
      const remaining = Math.max(0, freeMin - subtotal);
      const pct = Math.min(100, (subtotal / freeMin) * 100);
      el.shippingProgress.hidden = false;
      el.shippingProgressFill.style.width = `${pct}%`;
      el.shippingProgressText.textContent =
        remaining > 0
          ? `Te faltan ${formatMoney(remaining)} para envío gratis`
          : "¡Tienes envío gratis en tu pedido!";
    } else {
      el.shippingProgress.hidden = true;
    }

    if (count === 0) {
      el.cartEmpty.hidden = false;
      el.cartList.innerHTML = "";
      el.cartFooter.hidden = true;
      if (state.drawerView !== "success") {
        setDrawerView("cart");
      }
      return;
    }

    el.cartEmpty.hidden = true;
    el.cartList.innerHTML = state.cart
      .map((item) => {
        const metaParts = [];
        if (item.talla) metaParts.push(`Talla: ${item.talla}`);
        if (item.color) metaParts.push(`Color: ${item.color}`);
        return `
          <li class="cart-item">
            <div class="cart-item-img">
              <img src="${escapeHtml(item.imagen || PLACEHOLDER_SVG)}" alt="${escapeHtml(item.nombre)}" />
            </div>
            <div class="cart-item-info">
              <div class="cart-item-top">
                <span class="cart-item-title">${escapeHtml(item.nombre)}</span>
                <button type="button" class="cart-remove-btn" data-remove-key="${escapeHtml(item.key)}" aria-label="Quitar ${escapeHtml(item.nombre)}">&times;</button>
              </div>
              <span class="cart-item-meta">${escapeHtml(metaParts.join(" · "))}</span>
              <div class="cart-item-bottom">
                <div class="cart-qty">
                  <button type="button" data-qty-key="${escapeHtml(item.key)}" data-qty-delta="-1" aria-label="Disminuir">−</button>
                  <span>${item.cantidad}</span>
                  <button type="button" data-qty-key="${escapeHtml(item.key)}" data-qty-delta="1" aria-label="Aumentar">+</button>
                </div>
                <span class="cart-item-total">${formatMoney(item.precio * item.cantidad)}</span>
              </div>
            </div>
          </li>`;
      })
      .join("");

    el.cartList.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => (img.src = PLACEHOLDER_SVG), { once: true });
    });

    el.cartItemCountText.textContent = `${count} ${count === 1 ? "prenda" : "prendas"}`;
    el.cartSubtotal.textContent = formatMoney(subtotal);
    if (canShowBs()) {
      el.cartBsRow.hidden = false;
      el.cartBsLabel.textContent = `Total BCV (Bs. ${formatRate(state.tasaBs)})`;
      el.cartSubtotalBs.textContent = formatBs(subtotal);
    } else {
      el.cartBsRow.hidden = true;
    }

    setDrawerView(state.drawerView);
  }

  function openCart(view) {
    if (view) state.drawerView = view;
    else if (state.drawerView === "success") state.drawerView = "cart";
    renderCart();
    el.cartBackdrop.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeCart() {
    el.cartBackdrop.hidden = true;
    if (el.productModalBackdrop.hidden) {
      document.body.classList.remove("no-scroll");
    }
  }

  function getSelectedDeliveryType() {
    const checked = el.checkoutForm.querySelector('input[name="deliveryType"]:checked');
    return checked ? checked.value : "Delivery";
  }

  function buildWhatsAppMessage() {
    const lines = [];
    lines.push(config.mensajeIntro || "¡Hola VÉRTICE! Quiero pedir estas prendas:");
    lines.push("");
    lines.push(`*Tienda:* ${config.nombre}`);
    lines.push("──────────────────");

    state.cart.forEach((item, index) => {
      const details = [];
      if (item.talla) details.push(`Talla: ${item.talla}`);
      if (item.color) details.push(`Color: ${item.color}`);
      const detailStr = details.length ? ` (${details.join(", ")})` : "";
      lines.push(
        `${index + 1}. *${item.nombre}*${detailStr}\n   ${item.cantidad} x ${formatMoney(item.precio)} = *${formatMoney(
          item.precio * item.cantidad
        )}*`
      );
    });

    const subtotal = getCartSubtotal();
    lines.push("──────────────────");
    lines.push(`*Total USD:* ${formatMoney(subtotal)}`);
    if (canShowBs()) {
      lines.push(`*Total en Bs. (BCV ${formatRate(state.tasaBs)}):* ${formatBs(subtotal)}`);
    }

    const name = el.customerName.value.trim() || "(Por confirmar)";
    const phone = el.customerPhone.value.trim();
    const delivery = getSelectedDeliveryType();
    const address = el.customerAddress.value.trim();
    const notes = el.orderNotes.value.trim();

    lines.push("");
    lines.push(`*Cliente:* ${name}`);
    if (phone) lines.push(`*Teléfono:* ${phone}`);
    lines.push(`*Entrega:* ${delivery}`);
    if (delivery === "Delivery" && address) lines.push(`*Dirección:* ${address}`);
    if (notes) lines.push(`*Notas:* ${notes}`);

    return lines.join("\n");
  }

  function updateMessagePreview() {
    el.whatsappPreviewText.textContent = buildWhatsAppMessage();
  }

  function submitWhatsAppOrder() {
    const name = el.customerName.value.trim();
    const delivery = getSelectedDeliveryType();
    const address = el.customerAddress.value.trim();

    let valid = true;
    if (!name) {
      el.nameError.hidden = false;
      el.customerName.focus();
      valid = false;
    } else {
      el.nameError.hidden = true;
    }

    if (delivery === "Delivery" && !address) {
      el.addressError.hidden = false;
      if (valid) el.customerAddress.focus();
      valid = false;
    } else {
      el.addressError.hidden = true;
    }

    if (!valid || state.cart.length === 0) return;

    const message = buildWhatsAppMessage();
    const cleanPhone = sanitizePhone(config.whatsapp);
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    state.lastOrderMessage = message;
    state.lastOrderUrl = url;
    el.reopenWhatsAppLink.href = url;

    window.open(url, "_blank", "noopener");
    recordOrder({
      tipo: "Catálogo",
      cliente: name,
      telefono: el.customerPhone.value.trim(),
      entrega: delivery,
      direccion: address,
      notas: el.orderNotes.value.trim(),
      items: state.cart.map((i) => ({
        id: i.id,
        nombre: i.nombre,
        talla: i.talla,
        color: i.color,
        cantidad: i.cantidad,
        precio: i.precio
      })),
      totalUsd: getCartSubtotal(),
      totalBs: canShowBs() ? getCartSubtotal() * state.tasaBs : 0,
      tasaBs: state.tasaBs
    });
    setDrawerView("success");
  }

  // Analítica de visitantes y registro de pedidos
  const visitSession = {
    id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAt: Date.now(),
    device: window.innerWidth < 768 ? "Móvil" : "PC",
    searches: [],
    categories: [],
    viewed: [],
    cartAdds: 0,
    ordered: false
  };

  let searchLogTimer = null;

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJsonStorage(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignorar
    }
  }

  function sendWebhookEvent(type, payload) {
    const url = String(config.analyticsWebhookUrl || "").trim();
    if (!url) return;
    try {
      const body = JSON.stringify({ type, timestamp: new Date().toISOString(), payload });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }));
      } else {
        fetch(url, { method: "POST", mode: "no-cors", body }).catch(() => {});
      }
    } catch {
      // Ignorar
    }
  }

  function getAnalyticsStore() {
    const base = loadJsonStorage(ANALYTICS_KEY, null);
    if (base && Array.isArray(base.visits)) return base;
    return {
      visits: [],
      searchCounts: {},
      categoryCounts: {},
      productViews: {},
      productCartAdds: {}
    };
  }

  function syncVisitRecord() {
    const store = getAnalyticsStore();
    const durationSec = Math.max(1, Math.round((Date.now() - visitSession.startedAt) / 1000));
    const idx = store.visits.findIndex((v) => v.id === visitSession.id);
    const entry = {
      id: visitSession.id,
      startedAt: new Date(visitSession.startedAt).toISOString(),
      date: new Date(visitSession.startedAt).toISOString().slice(0, 10),
      durationSec,
      device: visitSession.device,
      searches: visitSession.searches.slice(0, 10),
      categories: visitSession.categories.slice(0, 10),
      viewedCount: visitSession.viewed.length,
      cartAdds: visitSession.cartAdds,
      ordered: visitSession.ordered
    };
    if (idx === -1) {
      store.visits.unshift(entry);
      if (store.visits.length > 250) store.visits.length = 250;
    } else {
      store.visits[idx] = entry;
    }
    saveJsonStorage(ANALYTICS_KEY, store);
  }

  function trackSearchTerm(term) {
    const clean = String(term || "").trim().toLowerCase();
    if (clean.length < 2) return;
    const store = getAnalyticsStore();
    store.searchCounts[clean] = (store.searchCounts[clean] || 0) + 1;
    if (!visitSession.searches.includes(clean)) visitSession.searches.push(clean);
    saveJsonStorage(ANALYTICS_KEY, store);
    syncVisitRecord();
    sendWebhookEvent("search", { term: clean, sessionId: visitSession.id });
  }

  function trackCategory(cat) {
    if (!cat || cat === "Todas") return;
    const store = getAnalyticsStore();
    store.categoryCounts[cat] = (store.categoryCounts[cat] || 0) + 1;
    if (!visitSession.categories.includes(cat)) visitSession.categories.push(cat);
    saveJsonStorage(ANALYTICS_KEY, store);
    syncVisitRecord();
  }

  function createVisitorId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
      const random = Math.floor(Math.random() * 16);
      return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
    });
  }

  function getVisitorId() {
    try {
      const saved = localStorage.getItem(VIEWER_ID_KEY);
      if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
      const id = createVisitorId();
      localStorage.setItem(VIEWER_ID_KEY, id);
      return id;
    } catch {
      return createVisitorId();
    }
  }

  async function recordGlobalProductView(productId) {
    const { error } = await supabaseClient.rpc("record_catalog_product_view", {
      p_product_id: String(productId),
      p_visitor_id: getVisitorId()
    });
    if (error) throw error;

    const { data, error: feedError } = await supabaseClient.rpc("get_catalog_feed");
    if (feedError) throw feedError;
    productViewCounts = data && data.viewCounts ? data.viewCounts : {};
    renderHeroShowcase();
  }

  function trackProductView(product) {
    if (!product) return;
    const store = getAnalyticsStore();
    const label = product.nombre || product.id;
    store.productViews[label] = (store.productViews[label] || 0) + 1;
    if (!visitSession.viewed.includes(label)) visitSession.viewed.push(label);
    saveJsonStorage(ANALYTICS_KEY, store);
    syncVisitRecord();
    if (supabaseClient) {
      recordGlobalProductView(product.id).catch((error) => {
        console.error("No se pudo registrar la visita del producto.", error);
      });
    }
  }

  function trackCartAdd(product) {
    if (!product) return;
    const store = getAnalyticsStore();
    const label = product.nombre || product.id;
    store.productCartAdds[label] = (store.productCartAdds[label] || 0) + 1;
    visitSession.cartAdds += 1;
    saveJsonStorage(ANALYTICS_KEY, store);
    syncVisitRecord();
  }

  function recordOrder(orderData) {
    const orders = loadJsonStorage(ORDERS_KEY, []);
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
    const entry = {
      id: `PED-${now.getTime().toString().slice(-6)}`,
      createdAt: now.toISOString(),
      date: localDate,
      estado: "Pendiente",
      ...orderData
    };
    orders.unshift(entry);
    saveJsonStorage(ORDERS_KEY, orders);
    visitSession.ordered = true;
    syncVisitRecord();
    sendWebhookEvent("order", entry);
  }

  function initAnalytics() {
    syncVisitRecord();
    sendWebhookEvent("visit", {
      sessionId: visitSession.id,
      device: visitSession.device,
      date: new Date().toISOString().slice(0, 10)
    });
    setInterval(syncVisitRecord, 10000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") syncVisitRecord();
    });
    window.addEventListener("pagehide", syncVisitRecord);
  }

  // Eventos
  function bindEvents() {
    if (el.bcvCompactBtn) {
      el.bcvCompactBtn.addEventListener("click", () => fetchLiveBcvRate(true));
    }

    el.searchToggleBtn.addEventListener("click", () => {
      const opening = el.searchDrawer.hidden;
      el.searchDrawer.hidden = !opening;
      if (opening) el.searchInput.focus();
    });

    function handleSearch(val) {
      state.search = val;
      el.searchInput.value = val;
      el.inlineSearchInput.value = val;
      el.searchClearBtn.hidden = !val;
      renderProducts();
      clearTimeout(searchLogTimer);
      searchLogTimer = setTimeout(() => trackSearchTerm(val), 750);
    }

    el.searchInput.addEventListener("input", (e) => handleSearch(e.target.value));
    el.inlineSearchInput.addEventListener("input", (e) => handleSearch(e.target.value));
    el.searchClearBtn.addEventListener("click", () => {
      handleSearch("");
      el.searchInput.focus();
    });

    el.categoryPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      trackCategory(state.category);
      renderCategories();
      renderProducts();
    });

    el.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    el.resetFiltersBtn.addEventListener("click", () => {
      state.category = "Todas";
      handleSearch("");
      renderCategories();
      renderProducts();
    });

    el.productGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-product-id]");
      if (card) {
        const prod = products.find((p) => String(p.id) === String(card.dataset.productId));
        trackProductView(prod);
        openProductModal(card.dataset.productId);
      }
    });

    el.productGrid.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest("[data-product-id]");
        if (card) {
          e.preventDefault();
          openProductModal(card.dataset.productId);
        }
      }
    });

    el.modalCloseBtn.addEventListener("click", closeProductModal);
    el.productModalBackdrop.addEventListener("click", (e) => {
      if (e.target === el.productModalBackdrop) closeProductModal();
    });

    el.modalThumbs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-thumb-src]");
      if (!btn) return;
      el.modalMainImg.src = btn.dataset.thumbSrc;
      el.modalThumbs.querySelectorAll(".modal-thumb").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
    });

    el.modalColorOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color-name]");
      if (!btn) return;
      state.selectedColor = btn.dataset.colorName;
      el.modalSelectedColorName.textContent = state.selectedColor;
      el.modalColorOptions.querySelectorAll(".color-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    el.modalSizeOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-size]");
      if (!btn) return;
      state.selectedSize = btn.dataset.size;
      el.modalSelectedSize.textContent = state.selectedSize;
      el.modalSizeOptions.querySelectorAll(".size-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    el.modalQtyMinus.addEventListener("click", () => {
      state.selectedQty = Math.max(1, state.selectedQty - 1);
      el.modalQtyVal.textContent = String(state.selectedQty);
    });

    el.modalQtyPlus.addEventListener("click", () => {
      state.selectedQty = Math.min(20, state.selectedQty + 1);
      el.modalQtyVal.textContent = String(state.selectedQty);
    });

    el.modalAddBtn.addEventListener("click", () => {
      if (!state.activeProduct || state.activeProduct.disponible === false) return;
      trackCartAdd(state.activeProduct);
      addToCart(state.activeProduct, state.selectedSize, state.selectedColor, state.selectedQty);
      closeProductModal();
      openCart("cart");
    });

    if (el.customOrderWhatsAppBtn) {
      el.customOrderWhatsAppBtn.addEventListener("click", () => {
        recordOrder({
          tipo: "Personalizada",
          cliente: "Consulta personalizada",
          telefono: "",
          entrega: "Por definir",
          direccion: "",
          notas: "Solicitud desde botón Cotizar personalizada",
          items: [],
          totalUsd: 0,
          totalBs: 0,
          tasaBs: state.tasaBs
        });
      });
    }

    el.cartOpenBtn.addEventListener("click", () => openCart());
    el.cartCloseBtn.addEventListener("click", closeCart);
    el.cartBrowseBtn.addEventListener("click", () => {
      closeCart();
      document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
    });
    el.cartBackdrop.addEventListener("click", (e) => {
      if (e.target === el.cartBackdrop) closeCart();
    });

    el.cartList.addEventListener("click", (e) => {
      const qtyBtn = e.target.closest("[data-qty-key]");
      if (qtyBtn) {
        updateCartItemQty(qtyBtn.dataset.qtyKey, Number(qtyBtn.dataset.qtyDelta));
        return;
      }
      const removeBtn = e.target.closest("[data-remove-key]");
      if (removeBtn) {
        removeCartItem(removeBtn.dataset.removeKey);
      }
    });

    el.clearCartBtn.addEventListener("click", () => {
      if (state.cart.length && confirm("¿Vaciar todo el carrito?")) {
        clearCart();
      }
    });

    el.goToCheckoutBtn.addEventListener("click", () => setDrawerView("checkout"));
    el.cartBackBtn.addEventListener("click", () => setDrawerView("cart"));
    el.sendWhatsAppBtn.addEventListener("click", submitWhatsAppOrder);

    el.checkoutForm.addEventListener("input", () => {
      if (el.customerName.value.trim()) el.nameError.hidden = true;
      if (el.customerAddress.value.trim()) el.addressError.hidden = true;
      updateMessagePreview();
    });

    el.checkoutForm.addEventListener("change", (e) => {
      if (e.target.name === "deliveryType") {
        el.addressFieldGroup.hidden = e.target.value !== "Delivery";
      }
      updateMessagePreview();
    });

    el.copyOrderBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(state.lastOrderMessage);
        showToast("Mensaje copiado al portapapeles");
      } catch {
        showToast("No se pudo copiar automáticamente");
      }
    });

    el.clearAfterOrderBtn.addEventListener("click", () => {
      clearCart();
      closeCart();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!el.productModalBackdrop.hidden) closeProductModal();
        else if (!el.cartBackdrop.hidden) closeCart();
      }
    });
  }

  // Efectos dinámicos: barra de scroll + reveal al hacer scroll
  function initMotion() {
    const progressEl = document.getElementById("scrollProgress");
    if (progressEl) {
      const updateProgress = () => {
        const doc = document.documentElement;
        const scrollable = doc.scrollHeight - doc.clientHeight;
        const pct = scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0;
        progressEl.style.width = `${pct}%`;
      };
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();
    }

    const targets = document.querySelectorAll(".custom-promo-inner, .step-card, .section-header");
    if (!("IntersectionObserver" in window)) return;

    targets.forEach((node, idx) => {
      node.classList.add("reveal");
      node.style.transitionDelay = `${(idx % 3) * 70}ms`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach((node) => observer.observe(node));
  }

  async function refreshSupabaseProducts() {
    const { data, error } = await supabaseClient.rpc("get_catalog_feed");
    if (error) throw error;
    if (!data || data.initialized !== true || !Array.isArray(data.products)) return;

    allProducts = data.products;
    products = allProducts.filter((product) => !product.oculto);
    productViewCounts = data.viewCounts || {};
    renderHeroShowcase();
    renderCategories();
    renderProducts();
  }

  // Inicializar
  applyConfig();
  renderHeroShowcase();
  renderCategories();
  renderProducts();
  updateCartBadge(false);
  bindEvents();
  initMotion();
  initAnalytics();

  // Sincronizar tasa oficial BCV del día en segundo plano
  if (config.mostrarBs && config.usarTasaBcvAutomatica !== false) {
    fetchLiveBcvRate(false);
  }

  if (supabaseClient) {
    refreshSupabaseProducts().catch((error) => {
      console.error("No se pudo cargar el catálogo desde Supabase.", error);
      showToast("No se pudo actualizar el catálogo en la nube; se muestran los productos guardados.");
    });
  }
})();
