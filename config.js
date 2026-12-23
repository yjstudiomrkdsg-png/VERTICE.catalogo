/**
 * Configuración principal de VÉRTICE.
 * Puedes editar este archivo directamente o usar admin.html
 * para generar una versión actualizada y reemplazarla en GitHub.
 */
window.TIENDA_CONFIG = {
  nombre: "VÉRTICE",
  subtitulo: "Franelas urbanas & cultura musical",
  anuncio: "Estampado frontal y espalda · Pedidos directos por WhatsApp",
  // Número de WhatsApp en formato internacional (sin "+" ni espacios ni guiones).
  // 04248188581 -> 584248188581
  whatsapp: "584248188581",
  whatsappVisible: "+58 424 818 8581",
  // Cuando tengas el link real de Instagram, colócalo en instagramUrl.
  // Si queda vacío, el enlace de Instagram se oculta automáticamente en el pie de página.
  instagram: "",
  instagramUrl: "",
  direccion: "Cumaná, Edo. Sucre, Venezuela",
  horario: "Lun a Sáb · Atención por WhatsApp",
  moneda: "USD",
  simboloMoneda: "$",
  // Precios en bolívares anclados a la tasa oficial BCV del día.
  mostrarBs: true,
  usarTasaBcvAutomatica: true,
  // Tasa de respaldo (BCV oficial de referencia: 23/12/2026) por si falla la conexión.
  tasaBs: 948.97,
  tasaBsFecha: "2026-12-23",
  // Coloca un monto mínimo si deseas barra de envío gratis (0 = oculta).
  envioGratisDesde: 0,
  // Sección comercial de prendas personalizadas
  personalizadoActivo: true,
  personalizadoTitulo: "¿Quieres un diseño único? Personalizamos tu prenda",
  personalizadoTexto: "Tú mandas: elige el estampado, tamaño del diseño, color, tipo de tela, talla y la cantidad que necesites.",
  // URL opcional de Google Apps Script para centralizar visitas y pedidos desde cualquier dispositivo.
  analyticsWebhookUrl: "",
  mensajeIntro: "¡Hola VÉRTICE! Quiero pedir las siguientes franelas:"
};
