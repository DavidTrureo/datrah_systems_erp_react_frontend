# Manual de Usuario y Operación — Datrah Core ERP

Guía práctica para contadores, administradores y operadores de **Datrah Core ERP** (Web: `https://datrah-systems-erp.web.app` y App Android/iOS).

---

## 1. Acceso y Roles del Sistema
- **ADMIN**: Control total, gestión de usuarios, auditoría y todos los módulos.
- **GERENCIA / FINANZAS**: Tesorería, Conciliación Bancaria, F29, Contabilidad y Remuneraciones.
- **VENTAS**: POS/Facturación, Cotizaciones, Clientes y MSP.
- **BODEGA**: Inventario, Kardex, Compras y Proveedores.

---

## 2. Formato de Fechas (Notación Latina vs. Base de Datos)
- En pantalla, los períodos y fechas se muestran en formato latino **`MM-YYYY`** y **`DD-MM-YYYY`**.
- Internamente en la base de datos (PostgreSQL) se almacenan en estándar **ISO 8601 (`YYYY-MM` / `YYYY-MM-DD`)** para garantizar orden cronológico exacto.

---

## 3. Módulos Principales

### A. Facturación (POS) y Cotizaciones
1. Selecciona productos (manualmente o con escáner QR/código de barras).
2. Elige cliente y método de pago (`EFECTIVO`, `TARJETA`, `TRANSFERENCIA`, `CREDITO`).
3. Al emitir, el sistema descuenta stock en **Kardex** y genera automáticamente el asiento contable en el **Libro Diario**.
4. Si necesitas revertir una venta, usa **Anular / Nota de Crédito**: repone el stock y reversa la contabilidad.

### B. Tesorería / Finanzas (Estilo Clay + F29)
- **Flujo de Caja Real y Proyectado (30 / 60 / 90 días)**: cruza saldo en caja, CxC, CxP y contratos MSP activos.
- **Conciliación Bancaria en la Nube**:
  1. Sube tu cartola Excel/CSV del banco (`Importar Cartola`).
  2. Configura **Reglas Automáticas** (ej. si la descripción contiene `COMISION`, categorizar en *Gastos Bancarios*).
  3. Presiona **Auto-Conciliar (Nube)** para cruzar automáticamente reglas y montos exactos.
- **Pre-cálculo F29 (IVA Mensual)**: selecciona mes y año para ver IVA Débito (ventas), IVA Crédito (compras) y monto a pagar o remanente.

### C. Contabilidad y Cierre de Período
- Consulta **Libro Diario**, **Libro Mayor**, **Balance General** y **Estado de Resultados** en tiempo real.
- Usa **Cierre de Período** para bloquear meses ya declarados ante el SII e impedir asientos accidentales.

### D. Remuneraciones & Liquidaciones (Chile)
1. **Parámetros UF/UTM**: actualiza UF, UTM, IMM y topes imponibles del mes.
2. **Ficha de Trabajadores**: registra RUT, cargo, tipo de contrato, sueldo base, AFP (con tasa), Salud (`FONASA`/`ISAPRE`), colación y movilización.
3. **Generar Liquidación**: calcula sueldo proporcional, gratificación legal (25% tope 4,75 IMM/12), AFP, Salud, AFC (0,6% indefinido) e **Impuesto Único SII por tramos en UTM**.
4. **Acciones**: descarga **PDF**, aprueba/paga, **Centraliza en Contabilidad** y exporta **LRE (CSV)** o **Previred (.txt)**.

### E. MSP, Servidor MCP y Datrah Copilot
- **MSP**: gestiona contratos recurrentes (MRR) y tickets de soporte con horas facturables.
- **MCP (`POST /api/mcp`)**: conector JSON-RPC 2.0 para que asistentes externos de IA consulten datos del ERP con JWT.
- **Datrah Copilot**: responde al instante datos en vivo del ERP y normativa chilena; si no conoce una respuesta, usa **Enseñar al Copilot** para guardarla en PostgreSQL.
