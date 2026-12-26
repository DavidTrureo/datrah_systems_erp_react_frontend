import { downloadOrShareBlob } from './utils/excelExport';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

export interface Categoria {
  id?: number;
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export interface Producto {
  id?: number;
  codigoBarras: string;
  nombre: string;
  descripcion?: string;
  precioCompra: number;
  precioVenta: number;
  stockActual: number;
  stockMinimo: number;
  categoria?: Categoria;
  activo?: boolean;
}

export interface Cliente {
  id?: number;
  documentoIdentidad: string;
  nombre: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  activo?: boolean;
}

export interface DetalleFactura {
  id?: number;
  producto: Producto;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

export interface Factura {
  id?: number;
  numeroFactura: string;
  fechaEmision: string;
  cliente: Cliente;
  subtotal: number;
  impuestoPorcentaje: number;
  impuestoValor: number;
  descuento: number;
  descuentoGlobal?: number;
  total: number;
  montoPagado: number;
  estado: 'EMITIDA' | 'ANULADA' | 'PENDIENTE' | 'CREDITO_PENDIENTE';
  metodoPago: string;
  notas?: string;
  detalles: DetalleFactura[];
}

export interface Cotizacion {
  id: number;
  numeroCotizacion: string;
  fechaEmision: string;
  validezDias: number;
  cliente: Cliente | null;
  subtotal: number;
  impuestoPorcentaje: number;
  impuestoValor: number;
  descuento: number;
  descuentoGlobal: number;
  total: number;
  estado: string;
  notas: string | null;
  detalles: DetalleCotizacion[];
}

export interface DetalleCotizacion {
  id: number;
  producto: Producto;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

export interface Kardex {
  id?: number;
  producto: Producto;
  tipoMovimiento: 'ENTRADA' | 'SALIDA' | 'AJUSTE';
  cantidad: number;
  stockAnterior: number;
  stockPosterior: number;
  documentoReferencia?: string;
  motivo?: string;
  usuarioId?: number;
  fechaMovimiento: string;
}

export interface Usuario {
  id?: number;
  username: string;
  nombre: string;
  rut?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  rol: 'ADMIN' | 'BODEGA' | 'VENTAS' | 'FINANZAS' | 'GERENCIA';
  activo?: boolean;
  password?: string;
}

export interface Proveedor {
  id?: number;
  documentoIdentidad: string;
  nombre: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  activo?: boolean;
}

export interface DetalleCompra {
  id?: number;
  producto: Producto;
  cantidad: number;
  precioCompra: number;
  subtotal: number;
}

export interface Compra {
  id?: number;
  numeroDocumento: string;
  fechaCompra: string;
  proveedor: Proveedor;
  total: number;
  montoPagado: number;
  estado: 'COMPRADA' | 'ANULADA' | 'CREDITO_PENDIENTE';
  metodoPago: string;
  notas?: string;
  detalles: DetalleCompra[];
}

export interface FinanzasResumen {
  totalIngresos: number;
  totalEgresos: number;
  saldoNeto: number;
  outstandingCxC: number;
  outstandingCxP: number;
}

export interface TransaccionCaja {
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  monto: number;
  fecha: string;
  metodoPago: string;
  notas?: string;
}

export interface LoginResponse {
  id?: number;
  username?: string;
  nombre?: string;
  rol?: 'ADMIN' | 'BODEGA' | 'VENTAS' | 'FINANZAS' | 'GERENCIA';
  authenticated: boolean;
  token?: string;
}

export interface LogActividad {
  id?: number;
  usuarioId: number;
  usuarioUsername: string;
  accion: string;
  entidad: string;
  detalle: string;
  fecha: string;
}

const REQUEST_TIMEOUT_MS = 25_000;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  try {
    const currentUserRaw = localStorage.getItem('currentUser');
    if (currentUserRaw) {
      const currentUser = JSON.parse(currentUserRaw);
      if (currentUser.token) {
        headers['Authorization'] = `Bearer ${currentUser.token}`;
      }
    }
  } catch (e) {
    console.error('Error reading currentUser from localStorage', e);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        ...headers,
        ...(options?.headers || {}),
      },
      signal: options?.signal ?? controller.signal,
      ...options,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error('La solicitud tardó demasiado tiempo. Verifica tu conexión e intenta nuevamente.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      localStorage.removeItem('currentUser');
      window.dispatchEvent(new CustomEvent('datrah-session-expired'));
    }
    const errData = await response.json().catch(() => ({}));
    if (response.status === 429) {
      throw new Error(errData.error || errData.message || 'Demasiadas solicitudes. Espera un momento antes de reintentar.');
    }
    throw new Error(errData.message || errData.error || `Error calling ${path}: ${response.statusText}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

// --- CONTABILIDAD (Nuevos Reportes Financieros) ---
export interface LibroMayorRow {
  fecha: string;
  comprobante: string;
  glosa: string;
  debe: number;
  haber: number;
  saldo: number;
}

export interface CuentaSaldo {
  codigo: string;
  nombre: string;
  tipo: string;
  saldo: number;
}

export interface BalanceGeneralReport {
  activos: CuentaSaldo[];
  pasivos: CuentaSaldo[];
  patrimonio: CuentaSaldo[];
  totalActivos: number;
  totalPasivos: number;
  totalPatrimonio: number;
}

export interface EstadoResultadosReport {
  ingresos: CuentaSaldo[];
  egresos: CuentaSaldo[];
  totalIngresos: number;
  totalEgresos: number;
  utilidadNeta: number;
}

export const api = {
  // Precalentamiento de backend en Cloud Run
  warmup: () => {
    fetch(`${API_BASE_URL}/auth/login`, { method: 'OPTIONS' }).catch(() => {});
  },
  // Auth & Usuarios
  login: (credentials: { username: string; password?: string }) => 
    request<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getUsuarios: () => request<Usuario[]>('/auth/usuarios'),
  crearUsuario: (u: Partial<Usuario>) => request<Usuario>('/auth/registrar', { method: 'POST', body: JSON.stringify(u) }),
  actualizarUsuario: (id: number, u: Partial<Usuario>) => request<Usuario>(`/auth/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(u) }),

  // Logs / Auditoría
  getLogsActividad: () => request<LogActividad[]>('/logs'),

  // Categorias
  getCategorias: () => request<Categoria[]>('/categorias'),
  crearCategoria: (c: Categoria) => request<Categoria>('/categorias', { method: 'POST', body: JSON.stringify(c) }),
  actualizarCategoria: (id: number, c: Categoria) => request<Categoria>(`/categorias/${id}`, { method: 'PUT', body: JSON.stringify(c) }),
  eliminarCategoria: (id: number) => request<void>(`/categorias/${id}`, { method: 'DELETE' }),

  // Productos
  getProductos: () => request<Producto[]>('/productos'),
  getProducto: (id: number) => request<Producto>(`/productos/${id}`),
  crearProducto: (p: Producto) => request<Producto>('/productos', { method: 'POST', body: JSON.stringify(p) }),
  actualizarProducto: (id: number, p: Producto) => request<Producto>(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
  eliminarProducto: (id: number) => request<void>(`/productos/${id}`, { method: 'DELETE' }),
  getProductosBajoStock: () => request<Producto[]>('/productos/bajo-stock'),
  
  // Stock / Kardex
  registrarEntrada: (id: number, qty: number, doc: string, reason: string) => 
    request<Kardex>(`/productos/${id}/entrada`, { method: 'POST', body: JSON.stringify({ cantidad: qty, documentoReferencia: doc, motivo: reason }) }),
  registrarSalida: (id: number, qty: number, doc: string, reason: string) => 
    request<Kardex>(`/productos/${id}/salida`, { method: 'POST', body: JSON.stringify({ cantidad: qty, documentoReferencia: doc, motivo: reason }) }),
  registrarAjuste: (id: number, newStock: number, reason: string) => 
    request<Kardex>(`/productos/${id}/ajuste`, { method: 'POST', body: JSON.stringify({ stockNuevo: newStock, motivo: reason }) }),
  getKardex: (id: number) => request<Kardex[]>(`/productos/${id}/kardex`),

  // Clientes
  getClientes: () => request<Cliente[]>('/clientes'),
  crearCliente: (c: Cliente) => request<Cliente>('/clientes', { method: 'POST', body: JSON.stringify(c) }),
  actualizarCliente: (id: number, c: Cliente) => request<Cliente>(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(c) }),
  eliminarCliente: (id: number) => request<void>(`/clientes/${id}`, { method: 'DELETE' }),

  // Proveedores
  getProveedores: () => request<Proveedor[]>('/proveedores'),
  crearProveedor: (p: Proveedor) => request<Proveedor>('/proveedores', { method: 'POST', body: JSON.stringify(p) }),
  actualizarProveedor: (id: number, p: Proveedor) => request<Proveedor>(`/proveedores/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
  eliminarProveedor: (id: number) => request<void>(`/proveedores/${id}`, { method: 'DELETE' }),

  // Compras
  getCompras: () => request<Compra[]>('/compras'),
  getCompra: (id: number) => request<Compra>(`/compras/${id}`),
  crearCompra: (data: { numeroDocumento: string; proveedorId: number; notas?: string; metodoPago?: string; detalles: { productoId: number; cantidad: number; precioCompra: number }[] }) => 
    request<Compra>('/compras', { method: 'POST', body: JSON.stringify(data) }),
  anularCompra: (id: number) => request<Compra>(`/compras/${id}/anular`, { method: 'POST' }),

  // Facturas
  getFacturas: () => request<Factura[]>('/facturas'),
  crearFactura: (data: any) => request<Factura>('/facturas', { method: 'POST', body: JSON.stringify(data) }),
  anularFactura: (id: number) => request<void>(`/facturas/${id}/anular`, { method: 'POST' }),
  
  // Cotizaciones
  getCotizaciones: () => request<Cotizacion[]>('/cotizaciones'),
  crearCotizacion: (data: any) => request<Cotizacion>('/cotizaciones', { method: 'POST', body: JSON.stringify(data) }),
  cambiarEstadoCotizacion: (id: number, estado: string) => request<void>(`/cotizaciones/${id}/estado?estado=${estado}`, { method: 'PUT' }),

  descargarFacturaPdf: async (id: number) => {
    const headers: Record<string, string> = {};
    const currentUserRaw = localStorage.getItem('currentUser');
    if (currentUserRaw) {
      const currentUser = JSON.parse(currentUserRaw);
      if (currentUser.token) {
        headers['Authorization'] = `Bearer ${currentUser.token}`;
      }
    }
    const response = await fetch(`${API_BASE_URL}/facturas/${id}/pdf`, { headers });
    if (!response.ok) throw new Error('Error al descargar PDF');
    const blob = await response.blob();
    await downloadOrShareBlob(blob, `Factura_${id}.pdf`);
  },
  descargarVentasExcel: async () => {
    const headers: Record<string, string> = {};
    const currentUserRaw = localStorage.getItem('currentUser');
    if (currentUserRaw) {
      const currentUser = JSON.parse(currentUserRaw);
      if (currentUser.token) {
        headers['Authorization'] = `Bearer ${currentUser.token}`;
      }
    }
    const response = await fetch(`${API_BASE_URL}/facturas/excel`, { headers });
    if (!response.ok) throw new Error('Error al descargar Excel');
    const blob = await response.blob();
    const fileName = `Ventas_Datrah_${new Date().toISOString().slice(0, 10)}.xlsx`;
    await downloadOrShareBlob(blob, fileName);
  },

  // Reportes
  getVentasPorDia: () => request<{ fecha: string; total: number }[]>('/reportes/ventas-dia'),
  getProductosEstrella: () => request<{ nombre: string; cantidad: number }[]>('/reportes/productos-estrella'),

  // Finanzas / Tesorería (ERP)
  getFinanzasResumen: () => request<FinanzasResumen>('/finanzas/resumen'),
  getFinanzasCxC: () => request<Factura[]>('/finanzas/cxc'),
  getFinanzasCxP: () => request<Compra[]>('/finanzas/cxp'),
  registrarAbonoCxC: (id: number, data: { monto: number; metodoPago: string; notas?: string }) => 
    request<any>(`/finanzas/cxc/${id}/abono`, { method: 'POST', body: JSON.stringify(data) }),
  registrarAbonoCxP: (id: number, data: { monto: number; metodoPago: string; notas?: string }) => 
    request<any>(`/finanzas/cxp/${id}/abono`, { method: 'POST', body: JSON.stringify(data) }),
  getFinanzasTransacciones: () => request<TransaccionCaja[]>('/finanzas/transacciones'),
  getConciliacionMovimientos: () => request<MovimientoBancarioAPI[]>('/finanzas/conciliacion'),
  importarConciliacion: (movimientos: Omit<MovimientoBancarioAPI, 'id' | 'estado'>[]) =>
    request<MovimientoBancarioAPI[]>('/finanzas/conciliacion/importar', { method: 'POST', body: JSON.stringify(movimientos) }),
  conciliarMovimiento: (id: number, documentoConciliado?: string) =>
    request<MovimientoBancarioAPI>(`/finanzas/conciliacion/${id}/conciliar`, { method: 'POST', body: JSON.stringify({ documentoConciliado }) }),
  autoConciliar: () => request<{ conciliados: number; porRegla?: number; porCoincidencia?: number; pendientesRestantes: number }>('/finanzas/conciliacion/auto', { method: 'POST' }),
  eliminarMovimientoBancario: (id: number) => request<void>(`/finanzas/conciliacion/${id}`, { method: 'DELETE' }),
  getReglasConciliacion: () => request<ReglaConciliacion[]>('/finanzas/reglas'),
  crearReglaConciliacion: (regla: Omit<ReglaConciliacion, 'id' | 'activo'>) =>
    request<ReglaConciliacion>('/finanzas/reglas', { method: 'POST', body: JSON.stringify(regla) }),
  toggleReglaConciliacion: (id: number) => request<ReglaConciliacion>(`/finanzas/reglas/${id}/toggle`, { method: 'PUT' }),
  eliminarReglaConciliacion: (id: number) => request<void>(`/finanzas/reglas/${id}`, { method: 'DELETE' }),
  getProyeccionFlujoCaja: () => request<ProyeccionFlujoCaja>('/finanzas/proyeccion'),
  getResumenF29: (anio?: number, mes?: number) => {
    const params = new URLSearchParams();
    if (anio) params.set('anio', String(anio));
    if (mes) params.set('mes', String(mes));
    const qs = params.toString();
    return request<ResumenF29>(`/finanzas/f29${qs ? `?${qs}` : ''}`);
  },

  // Módulo MSP (Contratos Recurrentes y Tickets de Soporte)
  getContratosMsp: () => request<ContratoRecurrente[]>('/msp/contratos'),
  crearContratoMsp: (data: { clienteId: number; nombrePlan: string; descripcion?: string; montoMensual: number; frecuencia: string; diaCobro: number }) =>
    request<ContratoRecurrente>('/msp/contratos', { method: 'POST', body: JSON.stringify(data) }),
  cambiarEstadoContratoMsp: (id: number, estado: string) =>
    request<ContratoRecurrente>(`/msp/contratos/${id}/estado`, { method: 'PUT', body: JSON.stringify({ estado }) }),
  cobrarContratoMsp: (id: number) =>
    request<ContratoRecurrente>(`/msp/contratos/${id}/cobrar`, { method: 'POST' }),
  eliminarContratoMsp: (id: number) =>
    request<void>(`/msp/contratos/${id}`, { method: 'DELETE' }),
  getTicketsMsp: () => request<TicketSoporte[]>('/msp/tickets'),
  crearTicketMsp: (data: { clienteId: number; titulo: string; descripcion?: string; prioridad: string; horasTrabajadas?: number; tarifaHora?: number }) =>
    request<TicketSoporte>('/msp/tickets', { method: 'POST', body: JSON.stringify(data) }),
  actualizarTicketMsp: (id: number, data: { estado?: string; horasTrabajadas?: number; tarifaHora?: number; prioridad?: string }) =>
    request<TicketSoporte>(`/msp/tickets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarTicketMsp: (id: number) =>
    request<void>(`/msp/tickets/${id}`, { method: 'DELETE' }),

  // MCP (Model Context Protocol)
  getMcpInfo: () => request<{ protocol: string; serverName: string; version: string; endpoint: string }>('/mcp/info'),

  // Copilot IA con Aprendizaje Continuo y Normativa Chilena
  consultarCopilot: (pregunta: string) =>
    request<{ respuesta: string; fuente: string; conocimientoId?: number; aprendible?: boolean; preguntaOriginal?: string }>('/copilot/consultar', {
      method: 'POST',
      body: JSON.stringify({ pregunta }),
    }),
  enseniarCopilot: (pregunta: string, respuesta: string, palabrasClave?: string) =>
    request<{ id: number; preguntaEjemplo: string }>('/copilot/enseniar', {
      method: 'POST',
      body: JSON.stringify({ pregunta, respuesta, palabrasClave: palabrasClave || '' }),
    }),
  votarCopilot: (id: number, util: boolean) =>
    request<{ id: number; votosPositivos: number; votosNegativos: number }>(`/copilot/${id}/votar`, {
      method: 'POST',
      body: JSON.stringify({ util }),
    }),
  getSugerenciasCopilot: () => request<string[]>('/copilot/sugerencias'),

  // Remuneraciones / Nómina (Sueldos y Liquidaciones)
  getTrabajadores: () => request<Trabajador[]>('/remuneraciones/trabajadores'),
  crearTrabajador: (t: Partial<Trabajador>) => request<Trabajador>('/remuneraciones/trabajadores', { method: 'POST', body: JSON.stringify(t) }),
  actualizarTrabajador: (id: number, t: Partial<Trabajador>) => request<Trabajador>(`/remuneraciones/trabajadores/${id}`, { method: 'PUT', body: JSON.stringify(t) }),
  desactivarTrabajador: (id: number) => request<void>(`/remuneraciones/trabajadores/${id}`, { method: 'DELETE' }),
  getLiquidaciones: (periodo?: string) => request<LiquidacionSueldo[]>(`/remuneraciones/liquidaciones${periodo ? `?periodo=${periodo}` : ''}`),
  generarLiquidacion: (data: { trabajadorId: number; periodo: string; diasTrabajados: number; horasExtra?: number; bonos?: number; otrosDescuentos?: number }) =>
    request<LiquidacionSueldo>('/remuneraciones/liquidaciones', { method: 'POST', body: JSON.stringify(data) }),
  aprobarLiquidacion: (id: number) => request<LiquidacionSueldo>(`/remuneraciones/liquidaciones/${id}/aprobar`, { method: 'POST' }),
  pagarLiquidacion: (id: number) => request<LiquidacionSueldo>(`/remuneraciones/liquidaciones/${id}/pagar`, { method: 'POST' }),
  centralizarLiquidacion: (id: number) => request<LiquidacionSueldo>(`/remuneraciones/liquidaciones/${id}/centralizar`, { method: 'POST' }),
  eliminarLiquidacion: (id: number) => request<void>(`/remuneraciones/liquidaciones/${id}`, { method: 'DELETE' }),
  descargarLreCsv: async (periodo?: string) => {
    const currentUserRaw = localStorage.getItem('currentUser');
    const token = currentUserRaw ? JSON.parse(currentUserRaw).token : null;
    const res = await fetch(`${API_BASE_URL}/remuneraciones/lre${periodo ? `?periodo=${periodo}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Error al descargar LRE');
    const blob = await res.blob();
    await downloadOrShareBlob(blob, `LRE_${periodo || 'completo'}.csv`);
  },
  descargarPreviredTxt: async (periodo?: string) => {
    const currentUserRaw = localStorage.getItem('currentUser');
    const token = currentUserRaw ? JSON.parse(currentUserRaw).token : null;
    const res = await fetch(`${API_BASE_URL}/remuneraciones/previred${periodo ? `?periodo=${periodo}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Error al descargar Previred');
    const blob = await res.blob();
    await downloadOrShareBlob(blob, `PREVIRED_${periodo || 'completo'}.txt`);
  },
  getParametrosRemuneracion: (periodo?: string) =>
    request<ParametrosRemuneracion>(`/remuneraciones/parametros${periodo ? `?periodo=${periodo}` : ''}`),
  guardarParametrosRemuneracion: (params: ParametrosRemuneracion) =>
    request<ParametrosRemuneracion>('/remuneraciones/parametros', { method: 'POST', body: JSON.stringify(params) }),

  // Cierre de Períodos Contables, Notas de Crédito y Multi-Empresa
  getCierresPeriodo: () => request<CierrePeriodo[]>('/contabilidad/cierres'),
  toggleCierrePeriodo: (periodo: string) => request<CierrePeriodo>(`/contabilidad/cierres/${periodo}/toggle`, { method: 'POST' }),
  emitirNotaCredito: (facturaId: number) => request<{ ok: boolean; mensaje: string }>(`/facturas/${facturaId}/nota-credito`, { method: 'POST' }),
  getEmpresas: () => request<Empresa[]>('/empresas'),
  crearEmpresa: (e: Omit<Empresa, 'id' | 'activo'>) => request<Empresa>('/empresas', { method: 'POST', body: JSON.stringify(e) }),

  // Contabilidad (ERP)
  getCuentasContables: () => request<CuentaContable[]>('/contabilidad/cuentas'),
  crearCuentaContable: (cuenta: CuentaContable) => request<CuentaContable>('/contabilidad/cuentas', { method: 'POST', body: JSON.stringify(cuenta) }),
  getComprobantes: (start?: string, end?: string) => {
    let url = '/contabilidad/comprobantes';
    if (start && end) url += `?start=${start}&end=${end}`;
    return request<ComprobanteContable[]>(url);
  },
  crearComprobante: (comprobante: Partial<ComprobanteContable>) => request<ComprobanteContable>('/contabilidad/comprobantes', { method: 'POST', body: JSON.stringify(comprobante) }),
  anularComprobante: (id: number) => request<ComprobanteContable>(`/contabilidad/comprobantes/${id}/anular`, { method: 'POST' }),
  getLibroMayor: (cuentaId: number, start?: string, end?: string) => {
    let url = `/contabilidad/cuentas/${cuentaId}/mayor`;
    if (start && end) url += `?start=${start}&end=${end}`;
    return request<LibroMayorRow[]>(url);
  },
  getBalanceGeneral: (hasta?: string) => {
    let url = `/contabilidad/balance`;
    if (hasta) url += `?hasta=${hasta}`;
    return request<BalanceGeneralReport>(url);
  },
  getEstadoResultados: (start?: string, end?: string) => {
    let url = `/contabilidad/resultados`;
    if (start && end) url += `?start=${start}&end=${end}`;
    return request<EstadoResultadosReport>(url);
  },

  // Notificaciones Push (FCM)
  registrarFcmToken: (token: string) =>
    request<{ ok: boolean; message: string }>('/auth/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  enviarNotificacionPrueba: () =>
    request<{ ok: boolean; fcmInitialized: boolean; hasToken: boolean }>('/auth/fcm-test', {
      method: 'POST',
    }),
};

export interface CuentaContable {
  id?: number;
  codigo: string;
  nombre: string;
  tipo: string;
  imputable: boolean;
}

export interface DetalleComprobante {
  id?: number;
  cuenta: CuentaContable;
  debe?: number;
  haber?: number;
  glosaLinea?: string;
}

export interface ComprobanteContable {
  id?: number;
  tipo: string;
  numeroComprobante: number;
  fecha: string;
  glosa: string;
  estado: string;
  detalles: DetalleComprobante[];
}

export interface MovimientoBancarioAPI {
  id: number;
  banco: string;
  fecha: string;
  descripcion: string;
  referencia?: string;
  monto: number;
  tipo: 'ABONO' | 'CARGO';
  estado: 'PENDIENTE' | 'CONCILIADO';
  documentoConciliado?: string;
}

export interface ProyeccionFlujoCaja {
  saldoActual: number;
  ingresosRecurrentesMensuales: number;
  cxcPendiente: number;
  cxpPendiente: number;
  horizonte: {
    periodo: string;
    saldoProyectado: number;
    ingresosEsperados: number;
    egresosEsperados: number;
  }[];
}

export interface ResumenF29 {
  periodo: string;
  cantidadFacturasVenta: number;
  ventasNetas: number;
  ivaDebito: number;
  ventasTotales: number;
  cantidadCompras: number;
  comprasNetas: number;
  ivaCredito: number;
  comprasTotales: number;
  ivaAPagar: number;
  remanenteCreditoFiscal: number;
}

export interface ContratoRecurrente {
  id: number;
  cliente: Cliente;
  nombrePlan: string;
  descripcion?: string;
  montoMensual: number;
  frecuencia: 'MENSUAL' | 'TRIMESTRAL' | 'ANUAL';
  diaCobro: number;
  proximaFechaCobro: string;
  estado: 'ACTIVO' | 'PAUSADO' | 'FINALIZADO';
}

export interface TicketSoporte {
  id: number;
  cliente: Cliente;
  titulo: string;
  descripcion?: string;
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  estado: 'ABIERTO' | 'EN_PROCESO' | 'RESUELTO' | 'FACTURADO';
  horasTrabajadas: number;
  tarifaHora: number;
  fechaCreacion: string;
  fechaCierre?: string;
}

export interface ReglaConciliacion {
  id: number;
  nombre: string;
  patronTexto: string;
  tipoMovimiento: 'ABONO' | 'CARGO' | 'CUALQUIERA';
  categoriaDestino: string;
  prioridad: number;
  activo: boolean;
}

export interface Trabajador {
  id: number;
  rut: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  cargo: string;
  fechaIngreso: string;
  tipoContrato: 'INDEFINIDO' | 'PLAZO_FIJO' | 'HONORARIOS';
  sueldoBase: number;
  gratificacionLegal: boolean;
  afp: string;
  tasaAfp: number;
  salud: string;
  porcentajeSalud: number;
  colacion: number;
  movilizacion: number;
  activo: boolean;
}

export interface LiquidacionSueldo {
  id: number;
  trabajador: Trabajador;
  periodo: string;
  diasTrabajados: number;
  sueldoBaseCalculado: number;
  gratificacion: number;
  horasExtra: number;
  bonos: number;
  totalImponible: number;
  colacion: number;
  movilizacion: number;
  totalHaberes: number;
  descuentoAfp: number;
  descuentoSalud: number;
  descuentoAfc: number;
  impuestoUnico: number;
  otrosDescuentos: number;
  totalDescuentos: number;
  sueldoLiquido: number;
  estado: 'BORRADOR' | 'APROBADA' | 'PAGADA';
  centralizada: boolean;
  fechaCreacion: string;
  fechaPago?: string;
}

export interface ParametrosRemuneracion {
  id?: number;
  periodo: string;
  uf: number;
  utm: number;
  imm: number;
  topeAfpUf: number;
  topeAfcUf: number;
}

export interface CierrePeriodo {
  id: number;
  periodo: string;
  cerrado: boolean;
  cerradoPor: string;
  fechaCierre: string;
}

export interface Empresa {
  id: number;
  rut: string;
  razonSocial: string;
  giro?: string;
  direccion?: string;
  activo: boolean;
}
