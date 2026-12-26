# Datrah Systems ERP - Frontend (Web & Mobile)

Interfaz de usuario moderna de **Datrah Systems ERP (Facturación ERP)**, orientada a Punto de Venta (POS), inventario, tesorería y contabilidad, con soporte para **Web (PWA)** y aplicaciones nativas **Android / iOS** mediante Capacitor.

---

## Stack Tecnológico

- **React 19** (`19.2.x`) con **Code Splitting (`React.lazy` + `Suspense`)**
- **TypeScript 6** y **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`, `@tailwindcss/postcss`, **PostCSS** y **Autoprefixer**) — Dark Theme / Obsidian Glassmorphism con `@theme`
- **React Router 7**
- **Recharts 3** (gráficos de ventas y analítica)
- **Lucide React** (iconografía)
- **jsPDF 4 + jspdf-autotable 5** (generación de cotizaciones, tickets y reportes PDF)
- **SheetJS (`xlsx`)** (exportación e importación de planillas Excel/CSV)
- **html5-qrcode** (escaneo de códigos de barras y QR con cámara)
- **Capacitor 8** (`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/push-notifications`, `CapacitorHttp`)
- **Firebase Hosting** (despliegue web SPA con cabeceras de seguridad HTTP) y **Firebase Cloud Messaging (FCM)** (notificaciones push)
- **Oxlint** (análisis estático rápido)

---

## Módulos y Funcionalidades

- **Panel de Control (Dashboard)**: KPIs financieros en tiempo real, ventas por día, productos estrella y alertas de stock bajo.
- **Facturación (POS)**: Carrito de venta, cálculo automático de impuestos y descuentos, múltiples métodos de pago, emisión/anulación, descarga de PDF y exportación de ventas a Excel.
- **Cotizaciones**: Creación de presupuestos con días de validez, control de estado y generación de PDF.
- **Inventario & Kardex**: Productos, categorías, precios/márgenes, alertas periódicas de bajo stock, escáner de códigos de barras/QR (`BarcodeScannerModal`) y movimientos de Kardex (entradas, salidas y ajustes).
- **Compras y Proveedores**: Registro de abastecimiento con actualización de stock, compras a crédito y directorio de proveedores.
- **Clientes**: Gestión centralizada de clientes e información fiscal.
- **Tesorería / Finanzas**: Flujo de caja real, **Flujo de Caja Proyectado (30/60/90 días)**, **Pre-cálculo Tributario F29 (IVA Mensual)**, Cuentas por Cobrar (CxC), Cuentas por Pagar (CxP), registro de abonos y **Conciliación Bancaria** (importación de cartolas bancarias Excel/CSV respaldadas en PostgreSQL con emparejamiento automático o manual).
- **Gestión MSP & Conector MCP**: Contratos recurrentes (MRR mensual/trimestral/anual con avance de ciclo), Mesa de Ayuda (tickets con horas facturables) y panel informativo del servidor **MCP (Model Context Protocol JSON-RPC 2.0)** integrado.
- **Remuneraciones & Liquidaciones**: Ficha de trabajadores (AFP, Salud, contrato), cálculo automático de liquidaciones (gratificación legal, AFP, Salud, AFC, Impuesto Único), emisión de **PDF**, exportación **LRE (CSV)** y centralización contable.
- **Contabilidad (ERP)**: Plan de cuentas, comprobantes de doble partida (Libro Diario), Libro Mayor, Balance General, Estado de Resultados y **Cierre de Período Contable**.
- **Documentación**: Guía completa paso a paso disponible en [MANUAL_USUARIO.md](./MANUAL_USUARIO.md).
- **Administración**: Gestión de usuarios, control de acceso por roles (`ADMIN`, `GERENCIA`, `VENTAS`, `BODEGA`, `FINANZAS`) y auditoría de bitácora.
- **Productividad**:
  - **Command Palette (`Ctrl+K` / `Cmd+K`)**: búsqueda global instantánea de páginas, clientes, productos, facturas y cuentas contables.
  - **Datrah Copilot**: asistente flotante con aprendizaje continuo en PostgreSQL, consultas en vivo al ERP y base normativa chilena (SII / Código del Trabajo).
  - **Navegación Responsive**: sidebar off-canvas optimizado para escritorio y dispositivos móviles.

---

## Configuración e Instalación Local

### Variables de Entorno
El cliente HTTP (`src/api.ts`) lee la URL del backend desde `VITE_API_BASE_URL`:
- `.env.development`: `VITE_API_BASE_URL=http://localhost:8081/api`
- `.env.production`: URL pública de la API en producción (ej. Cloud Run / Render).

### Ejecutar en Desarrollo
```bash
npm install
npm run dev
```
Disponible en `http://localhost:5173`.

### Scripts Disponibles

| Script | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Vite |
| `npm run build` | Verifica tipos (`tsc -b`) y genera el bundle de producción en `dist/` |
| `npm run preview` | Previsualiza localmente el build de producción |
| `npm run lint` | Ejecuta el linter `oxlint` |
| `npm run test` | Ejecuta las pruebas unitarias con **Vitest** |
| `npm run cap:sync` | Compila la web y sincroniza el proyecto Android |
| `npm run cap:build` | Genera APK debug (`DatrahERP.apk`) |
| `npm run cap:build:release` | Genera APK release (`DatrahERP-Release.apk`) y actualiza `public/DatrahERP.apk` |
| `npm run cap:install` | Instala el APK debug vía `adb` |
| `npm run cap:install:release` | Instala el APK release vía `adb` |
| `npm run cap:sync:ios` | Compila la web y sincroniza el proyecto iOS |
| `npm run cap:open:ios` | Abre el proyecto iOS en Xcode |

---

## Despliegue Web (Firebase Hosting) y Seguridad

La configuración de SPA rewrites y cabeceras de seguridad HTTP está definida en `firebase.json` apuntando a `dist/`:
- **Cabeceras de Seguridad**: `Content-Security-Policy` (CSP), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security` (HSTS) y `Permissions-Policy`.
- **Resiliencia del Cliente HTTP (`src/api.ts`)**: Timeout automático de 25 segundos por solicitud (`AbortController`) y manejo de respuestas `429 Too Many Requests` ante límites de tráfico del backend.

```bash
npm run build
firebase deploy --only hosting
```

---

## Arquitectura de Estilos (Tailwind v4)

Los estilos globales residen en `src/index.css` usando `@import "tailwindcss/theme"` y `@import "tailwindcss/utilities"` con variables semánticas definidas en `@theme` (`--color-primary`, `--color-success`, `--color-danger`, `--color-warning`, `--color-muted`, `--color-darker`) sobre un tema oscuro por defecto con tipografía `Outfit`.
