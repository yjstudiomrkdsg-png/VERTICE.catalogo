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
├── supabase-config.js # URL del proyecto y clave pública de Supabase
├── productos.js      # Las prendas cargadas en el catálogo
├── admin.html        # Panel de administración del catálogo
├── admin.css         # Estilos del panel
├── admin.js          # Inicio de sesión, edición y sincronización con Supabase
├── supabase/
│   └── catalog-schema.sql # Tablas, RLS y políticas del catálogo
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

El catálogo público lee los productos visibles de Supabase. Desde `admin.html`, el dueño inicia sesión y puede agregar, editar, ocultar o eliminar productos. Las fotos seleccionadas desde un teléfono o computadora se suben al bucket público `product-images`, y cada cambio se guarda automáticamente en la base de datos; no hace falta un token de GitHub.

En la portada, las dos primeras tarjetas destacan los productos con más visitas agregadas (una por visitante y prenda al día); mientras se recopilan visitas, muestran los productos marcados como **Top Ventas**. La tercera tarjeta muestra el modelo más reciente según el orden del catálogo.

Para habilitar el acceso del dueño:

1. En Supabase, abre **Authentication → Users** y crea/invita al dueño con su correo.
2. Copia el UUID de esa cuenta y, en **SQL Editor**, ejecuta `insert into public.catalog_admins (user_id) values ('UUID-DE-LA-CUENTA');` reemplazando el texto entre comillas por el UUID real.
3. Abre `admin.html` y accede con ese correo y contraseña. Si la tabla aún está vacía, el primer inicio de sesión importa automáticamente los productos de `productos.js`.

La clave de `supabase-config.js` es una clave pública apta para el navegador; las políticas RLS limitan las escrituras a usuarios agregados a `catalog_admins`. Nunca incluyas una clave `service_role` o `sb_secret_` en los archivos del sitio.

## Notas rápidas

- **Precios:** las 12 prendas actualmente cargadas tienen `$15.00` como referencia; cámbialos cuando quieras desde `admin.html` o en `productos.js`.
- **Instagram:** agrega tu usuario y enlace real en `config.js` (`instagram` e `instagramUrl`) para que aparezca en el pie de página.
- **Tasa BCV:** se actualiza automáticamente al abrir el catálogo (`ve.dolarapi.com` / `rates.dolarvzla.com`). Si no hay conexión, usa la tasa guardada en caché o `tasaBs` en `config.js`.
- **Pedidos:** llegan directo a tu WhatsApp (`+58 424 818 8581`) sin métodos de pago en el formulario.
- **Ocultar enlace al panel:** elimina el enlace `Panel de administración` del pie de página en `index.html`.
