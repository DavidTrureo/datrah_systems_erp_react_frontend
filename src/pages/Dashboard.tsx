import { useEffect, useState } from 'react';
import { api, type Factura, type FinanzasResumen, type LoginResponse } from '../api';
import {
  DollarSign,
  Users,
  ShoppingBag,
  AlertTriangle,
  TrendingUp,
  Activity,
  ShoppingCart,
  Package,
  FileText,
  Truck,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  Award,
  CheckCircle2,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  ComposedChart,
  Line
} from 'recharts';

type ViewType =
  | 'dashboard'
  | 'facturacion'
  | 'cotizaciones'
  | 'inventario'
  | 'clientes'
  | 'compras'
  | 'proveedores'
  | 'finanzas'
  | 'administracion'
  | 'contabilidad';

interface DashboardProps {
  onNavigate?: (view: ViewType) => void;
  currentUser?: LoginResponse | null;
}

interface DashboardStats {
  totalVendido: number;
  totalClientes: number;
  totalProductos: number;
  alertasStock: number;
  cantidadFacturas: number;
}

interface ChartDataDay {
  fecha: string;
  total: number;
}

interface ChartDataProduct {
  nombre: string;
  cantidad: number;
}

export default function Dashboard({ onNavigate, currentUser }: DashboardProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalVendido: 0,
    totalClientes: 0,
    totalProductos: 0,
    alertasStock: 0,
    cantidadFacturas: 0,
  });
  const [recentInvoices, setRecentInvoices] = useState<Factura[]>([]);
  const [finanzas, setFinanzas] = useState<FinanzasResumen | null>(null);
  const [ventasDiaData, setVentasDiaData] = useState<ChartDataDay[]>([]);
  const [productosEstrellaData, setProductosEstrellaData] = useState<ChartDataProduct[]>([]);
  const [forecastData, setForecastData] = useState<{ dia: string; saldo: number }[]>([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [facturas, productos, clientes, vDia, pEstrella, fin] = await Promise.all([
          api.getFacturas(),
          api.getProductos(),
          api.getClientes(),
          api.getVentasPorDia(),
          api.getProductosEstrella(),
          api.getFinanzasResumen()
        ]);

        const emitidas = facturas.filter(f => f.estado === 'EMITIDA');
        const totalVendido = emitidas.reduce((sum, f) => sum + f.total, 0);
        const lowStock = productos.filter(p => Number(p.stockActual) <= Number(p.stockMinimo));

        setStats({
          totalVendido,
          totalClientes: clientes.length,
          totalProductos: productos.length,
          alertasStock: lowStock.length,
          cantidadFacturas: emitidas.length,
        });

        setRecentInvoices(facturas.slice(-5).reverse());
        setVentasDiaData(vDia);
        setProductosEstrellaData(pEstrella);
        setFinanzas(fin);

        const currentBalance = fin.saldoNeto || 0;
        const cxc = fin.outstandingCxC || 0;
        const cxp = fin.outstandingCxP || 0;
        let projected = currentBalance;
        const dailyCxC = cxc / 30;
        const dailyCxP = cxp / 30;
        const forecast: { dia: string; saldo: number }[] = [];
        const today = new Date();

        for (let i = 0; i <= 30; i++) {
          const date = new Date(today);
          date.setDate(date.getDate() + i);
          if (i > 0) {
            projected += dailyCxC - dailyCxP;
          }
          forecast.push({
            dia: date.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }),
            saldo: Math.round(projected)
          });
        }
        setForecastData(forecast);
      } catch (err) {
        console.error('Error cargando dashboard:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600/20 to-cyan-500/20 border border-sky-400/30 flex items-center justify-center shadow-lg shadow-sky-500/10">
            <img src="/logo.png" alt="Datrah Core ERP" className="w-11 h-11 rounded-xl object-contain animate-pulse" />
          </div>
          <div className="absolute -inset-1 rounded-2xl border-2 border-sky-400/40 border-t-transparent animate-spin"></div>
        </div>
        <p className="text-slate-400 text-sm font-medium tracking-wide animate-pulse">
          Cargando Datrah Core ERP...
        </p>
      </div>
    );
  }

  const barColors = ['#38bdf8', '#6366f1', '#10b981', '#f59e0b', '#ec4899'];
  const rawName = (currentUser?.nombre || 'Administrador').trim();
  const displayName = rawName.toLowerCase().startsWith('super ') ? rawName : rawName.split(' ')[0];
  const todayFormatted = new Date().toLocaleDateString('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const hasFinancialActivity =
    (finanzas?.saldoNeto || 0) !== 0 ||
    (finanzas?.outstandingCxC || 0) !== 0 ||
    (finanzas?.outstandingCxP || 0) !== 0;

  const quickActions: { label: string; sub: string; view: ViewType; icon: typeof ShoppingCart; gradient: string; border: string; iconColor: string }[] = [
    {
      label: 'Nueva Venta',
      sub: 'POS',
      view: 'facturacion',
      icon: ShoppingCart,
      gradient: 'from-sky-500/20 to-blue-600/10',
      border: 'border-sky-400/25 hover:border-sky-400/50',
      iconColor: 'text-sky-400'
    },
    {
      label: 'Inventario',
      sub: 'Stock',
      view: 'inventario',
      icon: Package,
      gradient: 'from-emerald-500/20 to-teal-600/10',
      border: 'border-emerald-400/25 hover:border-emerald-400/50',
      iconColor: 'text-emerald-400'
    },
    {
      label: 'Cotizar',
      sub: 'PDF',
      view: 'cotizaciones',
      icon: FileText,
      gradient: 'from-violet-500/20 to-indigo-600/10',
      border: 'border-violet-400/25 hover:border-violet-400/50',
      iconColor: 'text-violet-400'
    },
    {
      label: 'Compras',
      sub: 'Ingreso',
      view: 'compras',
      icon: Truck,
      gradient: 'from-amber-500/20 to-orange-600/10',
      border: 'border-amber-400/25 hover:border-amber-400/50',
      iconColor: 'text-amber-400'
    }
  ];

  return (
    <div className="space-y-5 pb-20">
      {/* Saludo Ejecutivo + Estado en Vivo */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-semibold tracking-wide mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            EN LÍNEA · DATRAH CORE ERP
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white m-0">
            Hola, {displayName}
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm capitalize mt-1 m-0">
            {todayFormatted} · Resumen ejecutivo en tiempo real
          </p>
        </div>

        {onNavigate && (
          <button
            onClick={() => onNavigate('facturacion')}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer border-0"
          >
            <ShoppingCart size={16} />
            Nueva Venta POS
            <ArrowUpRight size={15} />
          </button>
        )}
      </div>

      {/* Hero Card Financiera Premium (Estilo Fintech Flagship) */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-400/20 bg-gradient-to-br from-[#0e1b38] via-[#111936] to-[#0b1020] p-5 sm:p-6 shadow-[0_12px_40px_rgba(14,165,233,0.12)]">
        <div className="pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full bg-sky-500/15 blur-3xl"></div>
        <div className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-indigo-600/15 blur-3xl"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-sky-300/90 text-xs font-semibold uppercase tracking-wider">
              <DollarSign size={14} />
              Flujo Disponible (Caja y Bancos)
            </div>
            <div className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white">
              ${(finanzas?.saldoNeto || 0).toLocaleString('es-CL')}
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <TrendingUp size={14} />
              <span>Saldo líquido consolidado en tiempo real</span>
            </div>
          </div>

          {/* Mini-resumen operativo integrado */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 md:min-w-[300px]">
            <div
              onClick={() => onNavigate?.('clientes')}
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 p-3 text-center transition-colors cursor-pointer"
            >
              <div className="text-lg sm:text-xl font-bold text-white">{stats.totalClientes}</div>
              <div className="text-[11px] text-slate-400 font-medium mt-0.5">Clientes</div>
            </div>
            <div
              onClick={() => onNavigate?.('inventario')}
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 p-3 text-center transition-colors cursor-pointer"
            >
              <div className="text-lg sm:text-xl font-bold text-white">{stats.totalProductos}</div>
              <div className="text-[11px] text-slate-400 font-medium mt-0.5">Productos</div>
            </div>
            <div
              onClick={() => onNavigate?.('inventario')}
              className={`rounded-xl border p-3 text-center transition-colors cursor-pointer ${
                stats.alertasStock > 0
                  ? 'bg-rose-500/15 border-rose-500/35'
                  : 'bg-emerald-500/10 border-emerald-500/25'
              }`}
            >
              <div className={`text-lg sm:text-xl font-bold ${stats.alertasStock > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stats.alertasStock}
              </div>
              <div className="text-[11px] text-slate-300 font-medium mt-0.5">Stock Bajo</div>
            </div>
          </div>
        </div>
      </div>

      {/* Acciones Rápidas Táctiles (4 columnas en móvil y desktop) */}
      {onNavigate && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Accesos Rápidos
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.view}
                  onClick={() => onNavigate(action.view)}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3.5 px-2 rounded-2xl bg-gradient-to-b ${action.gradient} border ${action.border} transition-all active:scale-95 cursor-pointer`}
                >
                  <div className={`p-2 rounded-xl bg-[#090d16]/70 ${action.iconColor} shadow-inner`}>
                    <Icon size={18} />
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-white leading-tight text-center">
                    {action.label}
                  </span>
                  <span className="hidden sm:inline text-[10px] text-slate-400 font-medium">
                    {action.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Alerta de Inventario si existe */}
      {stats.alertasStock > 0 && (
        <div
          onClick={() => onNavigate?.('inventario')}
          className="rounded-2xl border border-rose-500/35 bg-gradient-to-r from-rose-500/15 to-rose-950/20 p-4 flex items-center gap-3.5 shadow-lg shadow-rose-950/20 cursor-pointer"
        >
          <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 shrink-0">
            <AlertTriangle size={20} className="animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="m-0 text-rose-300 font-bold text-sm">Alerta Crítica de Inventario</h4>
            <p className="m-0 text-slate-300 text-xs mt-0.5">
              Tienes <strong className="text-white">{stats.alertasStock} producto(s)</strong> bajo el stock mínimo. Toca para revisar.
            </p>
          </div>
          <ArrowUpRight size={16} className="text-rose-400 shrink-0" />
        </div>
      )}

      {/* Grilla KPI Bento 2x2 en móvil / 4x1 en desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => onNavigate?.('facturacion')}
          className="relative overflow-hidden rounded-2xl bg-[#111522] border border-white/10 p-4 hover:border-sky-400/35 transition-all cursor-pointer"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-sky-400 to-blue-600"></div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Ventas Totales</span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
            ${stats.totalVendido.toLocaleString('es-CL')}
          </div>
          <div className="text-[11px] text-sky-400 font-medium mt-1.5 truncate">
            {stats.cantidadFacturas} factura(s) emitida(s)
          </div>
        </div>

        <div
          onClick={() => onNavigate?.('finanzas')}
          className="relative overflow-hidden rounded-2xl bg-[#111522] border border-white/10 p-4 hover:border-amber-400/35 transition-all cursor-pointer"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-400 to-orange-500"></div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Por Cobrar (CxC)</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
            ${(finanzas?.outstandingCxC || 0).toLocaleString('es-CL')}
          </div>
          <div className="text-[11px] text-amber-400 font-medium mt-1.5 truncate">
            Créditos de clientes
          </div>
        </div>

        <div
          onClick={() => onNavigate?.('finanzas')}
          className="relative overflow-hidden rounded-2xl bg-[#111522] border border-white/10 p-4 hover:border-rose-400/35 transition-all cursor-pointer"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-rose-400 to-pink-600"></div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Por Pagar (CxP)</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center">
              <ShoppingBag size={16} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
            ${(finanzas?.outstandingCxP || 0).toLocaleString('es-CL')}
          </div>
          <div className="text-[11px] text-rose-400 font-medium mt-1.5 truncate">
            Proveedores pendientes
          </div>
        </div>

        <div
          onClick={() => onNavigate?.('contabilidad')}
          className="relative overflow-hidden rounded-2xl bg-[#111522] border border-white/10 p-4 hover:border-emerald-400/35 transition-all cursor-pointer"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Estado ERP</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 tracking-tight truncate">
            Óptimo
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-1.5 truncate">
            Contabilidad y FCM activos
          </div>
        </div>
      </div>

      {/* Live Ticker de Actividad Reciente (solo muestra ticker si hay facturas, sino barra compacta) */}
      {recentInvoices.length > 0 && (
        <div className="w-full bg-[#111522] overflow-hidden flex items-center border border-white/10 rounded-xl h-10 relative shadow-md">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full px-3 flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-wider text-white z-10 shrink-0">
            <Activity size={13} className="animate-pulse" /> LIVE
          </div>
          <div className="flex-1 overflow-hidden relative px-3">
            <div className="animate-ticker flex gap-8 whitespace-nowrap text-xs font-mono text-slate-400">
              {[...recentInvoices, ...recentInvoices].map((inv, i) => (
                <span key={i} className="flex items-center gap-2">
                  <span className={inv.estado === 'EMITIDA' ? 'text-emerald-400' : 'text-rose-400'}>
                    {inv.estado === 'EMITIDA' ? '▲' : '▼'}
                  </span>
                  {inv.numeroFactura}
                  <span className="text-white font-semibold">${inv.total.toLocaleString('es-CL')}</span>
                  <span className="text-slate-500">({inv.cliente?.nombre})</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Proyección de Flujo de Efectivo (30 Días) */}
      <div className="rounded-2xl bg-[#111522] border border-white/10 p-4 sm:p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="m-0 flex items-center gap-2 font-bold text-sm sm:text-base text-white">
            <TrendingUp size={18} className="text-emerald-400" />
            Proyección de Flujo (30 Días)
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-semibold">
            <Sparkles size={12} /> Datrah Forecaster
          </span>
        </div>

        {!hasFinancialActivity ? (
          <div className="rounded-xl bg-[#0b0f1a] border border-dashed border-white/10 py-7 px-4 flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
              <TrendingUp size={20} />
            </div>
            <p className="text-sm font-semibold text-white m-0">Tu proyección financiera cobrará vida aquí</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm m-0">
              Al emitir tu primera venta o registrar compras a crédito, calcularemos automáticamente tu liquidez a 30 días.
            </p>
            {onNavigate && (
              <button
                onClick={() => onNavigate('facturacion')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShoppingCart size={14} /> Emitir primera venta
              </button>
            )}
          </div>
        ) : (
          <div className="h-[220px] sm:h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="dia" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.12)', borderRadius: '12px', color: 'white' }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString('es-CL')}`, 'Liquidez Proyectada']}
                />
                <Area type="monotone" dataKey="saldo" fill="url(#colorForecast)" stroke="none" />
                <Line type="monotone" dataKey="saldo" stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 6, fill: '#10b981' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Gráficos Secundarios (Ventas Diarias + Top Productos) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Curva de ventas */}
        <div className="rounded-2xl bg-[#111522] border border-white/10 p-4 sm:p-5">
          <h3 className="m-0 mb-4 flex items-center gap-2 font-bold text-sm sm:text-base text-white">
            <BarChart3 size={17} className="text-sky-400" />
            Ventas Diarias (Histórico)
          </h3>
          {ventasDiaData.length === 0 ? (
            <div className="rounded-xl bg-[#0b0f1a] border border-dashed border-white/10 py-7 px-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center mb-2.5">
                <BarChart3 size={18} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-white m-0">Aún no hay ventas diarias</p>
              <p className="text-xs text-slate-400 mt-1 m-0">
                Aquí verás la evolución diaria de tu facturación.
              </p>
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ventasDiaData} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="fecha" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.12)', borderRadius: '10px', color: 'white' }}
                    formatter={(value: any) => [`$${Number(value).toLocaleString('es-CL')}`, 'Ventas']}
                  />
                  <Area type="monotone" dataKey="total" stroke="#38bdf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Productos estrella */}
        <div className="rounded-2xl bg-[#111522] border border-white/10 p-4 sm:p-5">
          <h3 className="m-0 mb-4 flex items-center gap-2 font-bold text-sm sm:text-base text-white">
            <Award size={17} className="text-indigo-400" />
            Top 5 Productos Estrella
          </h3>
          {productosEstrellaData.length === 0 ? (
            <div className="rounded-xl bg-[#0b0f1a] border border-dashed border-white/10 py-7 px-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-2.5">
                <Award size={18} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-white m-0">Sin ranking de productos todavía</p>
              <p className="text-xs text-slate-400 mt-1 m-0">
                Los artículos más vendidos aparecerán automáticamente aquí.
              </p>
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productosEstrellaData} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis
                    dataKey="nombre"
                    type="category"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    width={130}
                    tickFormatter={(val: string) => (val && val.length > 18 ? `${val.slice(0, 18)}…` : val)}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.12)', borderRadius: '10px', color: 'white' }}
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  />
                  <Bar dataKey="cantidad" name="Vendidos" radius={[0, 6, 6, 0]} barSize={16}>
                    {productosEstrellaData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={barColors[index % barColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Últimas Facturas Recientes (si existen) */}
      {recentInvoices.length > 0 && (
        <div className="rounded-2xl bg-[#111522] border border-white/10 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="m-0 flex items-center gap-2 font-bold text-sm sm:text-base text-white">
              <Clock size={16} className="text-sky-400" />
              Últimos Movimientos de Facturación
            </h3>
            {onNavigate && (
              <button
                onClick={() => onNavigate('facturacion')}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 bg-transparent border-0 cursor-pointer"
              >
                Ver todo
              </button>
            )}
          </div>
          <div className="divide-y divide-white/5">
            {recentInvoices.map((inv) => (
              <div key={inv.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{inv.numeroFactura}</div>
                  <div className="text-xs text-slate-400 truncate">{inv.cliente?.nombre || 'Cliente general'}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-white">${inv.total.toLocaleString('es-CL')}</div>
                  <div className={`text-[10px] font-semibold ${inv.estado === 'EMITIDA' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {inv.estado}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
