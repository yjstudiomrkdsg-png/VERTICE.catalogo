# VÉRTICE — Catálogo de Ropa y Diseños (GitHub Pages)

Catálogo web oficial de **VÉRTICE** con carrito de compras, cálculo automático en bolívares a **tasa oficial BCV del día** y envío de pedidos directo al WhatsApp (`04248188581`).

## Estructura lista para GitHub Pages

```text
.
├── .gitignore        # Ignora archivos basura del sistema
├── .nojekyll         # Acelera el despliegue en GitHub Pages
├── index.html        # Catálogo público para tus clientes
├── styles.css        # Estilos VÉRTICE (negro + azul cobalto #1700AC)
├── app.js            # Carrito, filtros, tasa BCV en vivo y WhatsApp
├── config.js         # Datos de la tienda (WhatsApp, BCV, ubicación)
├── productos.js      # Las prendas cargadas en el catálogo
├── admin.html        # Panel visual para cambiar precios o sumar diseños
├── admin.css         # Estilos del panel
├── admin.js          # Exportación de productos.js y config.js
├── README.md         # Esta guía
└── img/              # Logo y fotos optimizadas (sin espacios ni tildes)
    ├── logo.png
    ├── bad-bunny-baile-inolvidable.jpg
    ├── bad-bunny-yonaguni.jpg
    ├── bts-arirang.jpg
    ├── bts-bulletproof.jpg
    ├── canserbero-all-we-need.jpg
    ├── canserbero-tirone-collage.jpg
    ├── daddy-yankee-big-boss.jpg
    ├── danny-ocean-el-mundo.jpg
    ├── danny-ocean-retrato.jpg
    ├── elena-rose-caracas-2000.jpg
    ├── elena-rose-fenomenal.jpg
    └── karol-g-tropicoqueta.jpg
```

## Despliegue en GitHub Pages

El workflow `.github/workflows/pages.yml` publica el contenido de la raíz del repositorio en GitHub Pages cuando hay cambios en `main`. También se puede iniciar manualmente desde **Actions → Deploy to GitHub Pages → Run workflow**.

Para habilitarlo en GitHub:

1. Sube o confirma estos archivos en el repositorio, incluida la carpeta `.github/workflows/` y `img/`.
2. Ve a **Settings → Pages** y elige **GitHub Actions** en **Build and deployment → Source**.
3. Confirma los cambios en `main` o ejecuta **Run workflow**. El enlace publicado aparece en **Settings → Pages** y en el entorno `github-pages` de la ejecución.

El workflow escucha la rama `main`. Si la rama principal del repositorio tiene otro nombre, actualiza `branches` en `.github/workflows/pages.yml` para que coincida antes de desplegar.

## Administrar el catálogo

Desde `admin.html`, el dueño puede crear o editar prendas y elegir fotos desde un teléfono o computadora. Al pulsar **Publicar prendas + fotos a GitHub**, el panel sube las imágenes seleccionadas a `img/` y publica `productos.js`; GitHub Actions vuelve a desplegar el catálogo.

Para publicar directamente, el usuario necesita permiso de escritura en el repositorio y un token fino de GitHub limitado a ese repositorio con permiso **Contents: Read and write**. Si el repositorio está en otra cuenta, invítalo como colaborador. No guardes el token en un dispositivo compartido; también puedes descargar los archivos y subirlos manualmente.

## Notas rápidas

- **Precios:** las 12 prendas actualmente cargadas tienen `$15.00` como referencia; cámbialos cuando quieras desde `admin.html` o en `productos.js`.
- **Instagram:** agrega tu usuario y enlace real en `config.js` (`instagram` e `instagramUrl`) para que aparezca en el pie de página.
- **Tasa BCV:** se actualiza automáticamente al abrir el catálogo (`ve.dolarapi.com` / `rates.dolarvzla.com`). Si no hay conexión, usa la tasa guardada en caché o `tasaBs` en `config.js`.
- **Pedidos:** llegan directo a tu WhatsApp (`+58 424 818 8581`) sin métodos de pago en el formulario.
- **Ocultar enlace al panel:** si no quieres que aparezca el enlace `Panel de productos` en el pie de página público, borra la línea `<li><a href="admin.html">Panel de productos</a></li>` en `index.html`.
