import React, { useEffect, useState } from 'react';
import { api, type Cliente, type ContratoRecurrente, type TicketSoporte } from '../api';
import { useToast } from '../context/ToastContext';
import { CustomSelect } from '../components/CustomSelect';
import {
  Repeat,
  LifeBuoy,
  Cpu,
  PlusCircle,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Clock,
  DollarSign
} from 'lucide-react';

export default function Msp() {
  const { showSuccess, showError, showWarning } = useToast();
  const [tab, setTab] = useState<'contratos' | 'tickets' | 'mcp'>('contratos');
  const [contratos, setContratos] = useState<ContratoRecurrente[]>([]);
  const [tickets, setTickets] = useState<TicketSoporte[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [mcpInfo, setMcpInfo] = useState<{ protocol: string; serverName: string; version: string; endpoint: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal Contrato
  const [showContratoModal, setShowContratoModal] = useState(false);
  const [cClienteId, setCClienteId] = useState<string>('');
  const [cPlan, setCPlan] = useState('');
  const [cMonto, setCMonto] = useState<number>(0);
  const [cFrecuencia, setCFrecuencia] = useState<'MENSUAL' | 'TRIMESTRAL' | 'ANUAL'>('MENSUAL');
  const [cDia, setCDia] = useState<number>(1);
  const [cDesc, setCDesc] = useState('');

  // Modal Ticket
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [tClienteId, setTClienteId] = useState<string>('');
  const [tTitulo, setTTitulo] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tPrioridad, setTPrioridad] = useState<'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA'>('MEDIA');
  const [tHoras, setTHoras] = useState<number>(1);
  const [tTarifa, setTTarifa] = useState<number>(25000);

  useEffect(() => {
    cargarTodo();
  }, []);

  async function cargarTodo() {
    setLoading(true);
    try {
      const [cRes, tRes, clRes, mRes] = await Promise.all([
        api.getContratosMsp(),
        api.getTicketsMsp(),
        api.getClientes(),
        api.getMcpInfo().catch(() => null)
      ]);
      setContratos(cRes);
      setTickets(tRes);
      setClientes(clRes);
      setMcpInfo(mRes);
    } catch (err) {
      console.error(err);
      showError('No se pudo cargar la información del módulo MSP');
    } finally {
      setLoading(false);
    }
  }

  const mrrTotal = contratos
    .filter((c) => c.estado === 'ACTIVO')
    .reduce((acc, c) => acc + Number(c.montoMensual || 0), 0);

  const ticketsAbiertos = tickets.filter((t) => t.estado === 'ABIERTO' || t.estado === 'EN_PROCESO').length;
  const horasFacturables = tickets
    .filter((t) => t.estado === 'RESUELTO')
    .reduce((acc, t) => acc + Number(t.horasTrabajadas || 0) * Number(t.tarifaHora || 0), 0);

  const handleCrearContrato = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cClienteId || !cPlan.trim() || cMonto <= 0) {
      showWarning('Completa cliente, nombre del plan y monto mensual.');
      return;
    }
    try {
      await api.crearContratoMsp({
        clienteId: Number(cClienteId),
        nombrePlan: cPlan.trim(),
        descripcion: cDesc.trim(),
        montoMensual: cMonto,
        frecuencia: cFrecuencia,
        diaCobro: cDia
      });
      showSuccess('Contrato recurrente creado correctamente');
      setShowContratoModal(false);
      setCPlan('');
      setCMonto(0);
      setCDesc('');
      await cargarTodo();
    } catch (err: any) {
      showError(err.message || 'Error al crear contrato');
    }
  };

  const handleCrearTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tClienteId || !tTitulo.trim()) {
      showWarning('Selecciona un cliente e ingresa un título.');
      return;
    }
    try {
      await api.crearTicketMsp({
        clienteId: Number(tClienteId),
        titulo: tTitulo.trim(),
        descripcion: tDesc.trim(),
        prioridad: tPrioridad,
        horasTrabajadas: tHoras,
        tarifaHora: tTarifa
      });
      showSuccess('Ticket registrado correctamente');
      setShowTicketModal(false);
      setTTitulo('');
      setTDesc('');
      await cargarTodo();
    } catch (err: any) {
      showError(err.message || 'Error al crear ticket');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Repeat className="text-sky-400" size={24} /> Gestión MSP & Conector MCP
          </h1>
          <p className="text-secondary text-sm">
            Contratos recurrentes, mesa de ayuda con horas facturables y protocolo MCP gratuito para asistentes de IA.
          </p>
        </div>
      </div>

      {/* KPIs MSP */}
      <div className="grid-stats mb-6">
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">MRR Activo (Mensual)</span>
            <div className="card-stat-icon icon-blue"><DollarSign size={20} /></div>
          </div>
          <div className="card-stat-value text-white">${mrrTotal.toLocaleString('es-CL')}</div>
          <div className="text-xs text-success mt-1">{contratos.filter((c) => c.estado === 'ACTIVO').length} contratos activos</div>
        </div>
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Tickets Pendientes</span>
            <div className="card-stat-icon icon-warning"><LifeBuoy size={20} /></div>
          </div>
          <div className="card-stat-value text-warning">{ticketsAbiertos}</div>
          <div className="text-xs text-muted mt-1">{tickets.length} tickets totales</div>
        </div>
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Horas Resueltas por Facturar</span>
            <div className="card-stat-icon icon-blue"><Clock size={20} /></div>
          </div>
          <div className="card-stat-value text-primary">${horasFacturables.toLocaleString('es-CL')}</div>
          <div className="text-xs text-muted mt-1">Tickets listos para cobro</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="module-tabs-nav mb-5">
        <button className={`btn ${tab === 'contratos' ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2`} onClick={() => setTab('contratos')}>
          <Repeat size={16} /> Contratos Recurrentes
        </button>
        <button className={`btn ${tab === 'tickets' ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2`} onClick={() => setTab('tickets')}>
          <LifeBuoy size={16} /> Mesa de Ayuda / Horas
        </button>
        <button className={`btn ${tab === 'mcp' ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2`} onClick={() => setTab('mcp')}>
          <Cpu size={16} /> Servidor MCP (IA)
        </button>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-muted">Cargando módulo MSP...</div>
      ) : tab === 'contratos' ? (
        <div className="card">
          <div className="flex-between-center mb-4">
            <h2>Contratos y Planes Recurrentes</h2>
            <button className="btn btn-primary flex items-center gap-2" onClick={() => setShowContratoModal(true)}>
              <PlusCircle size={16} /> Nuevo Contrato
            </button>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Plan / Servicio</th>
                  <th>Frecuencia</th>
                  <th>Próximo Cobro</th>
                  <th className="text-right">Monto</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {contratos.length === 0 ? (
                  <tr><td colSpan={7} className="table-empty-row">No hay contratos recurrentes registrados.</td></tr>
                ) : contratos.map((c) => (
                  <tr key={c.id}>
                    <td className="font-semibold text-white">{c.cliente?.nombre}</td>
                    <td>{c.nombrePlan}</td>
                    <td><span className="badge badge-info">{c.frecuencia}</span></td>
                    <td>{c.proximaFechaCobro}</td>
                    <td className="text-right font-bold text-primary">${Number(c.montoMensual).toLocaleString('es-CL')}</td>
                    <td>
                      <span className={`badge ${c.estado === 'ACTIVO' ? 'badge-success' : 'badge-warning'}`}>{c.estado}</span>
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn btn-secondary btn-sm"
                          title="Registrar cobro y avanzar al siguiente ciclo"
                          onClick={async () => {
                            await api.cobrarContratoMsp(c.id);
                            showSuccess('Ciclo de cobro registrado');
                            await cargarTodo();
                          }}
                        >
                          <CheckCircle2 size={14} /> Cobrar
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          title={c.estado === 'ACTIVO' ? 'Pausar' : 'Activar'}
                          onClick={async () => {
                            await api.cambiarEstadoContratoMsp(c.id, c.estado === 'ACTIVO' ? 'PAUSADO' : 'ACTIVO');
                            await cargarTodo();
                          }}
                        >
                          {c.estado === 'ACTIVO' ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await api.eliminarContratoMsp(c.id);
                            await cargarTodo();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'tickets' ? (
        <div className="card">
          <div className="flex-between-center mb-4">
            <h2>Tickets de Soporte & Horas Facturables</h2>
            <button className="btn btn-primary flex items-center gap-2" onClick={() => setShowTicketModal(true)}>
              <PlusCircle size={16} /> Nuevo Ticket
            </button>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Cliente</th>
                  <th>Título</th>
                  <th>Prioridad</th>
                  <th>Horas</th>
                  <th className="text-right">Total Facturable</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr><td colSpan={8} className="table-empty-row">No hay tickets registrados.</td></tr>
                ) : tickets.map((t) => (
                  <tr key={t.id}>
                    <td>#{t.id}</td>
                    <td className="font-semibold text-white">{t.cliente?.nombre}</td>
                    <td>{t.titulo}</td>
                    <td>
                      <span className={`badge ${t.prioridad === 'CRITICA' || t.prioridad === 'ALTA' ? 'badge-danger' : 'badge-info'}`}>
                        {t.prioridad}
                      </span>
                    </td>
                    <td>{t.horasTrabajadas} h</td>
                    <td className="text-right font-bold text-success">
                      ${(Number(t.horasTrabajadas) * Number(t.tarifaHora)).toLocaleString('es-CL')}
                    </td>
                    <td>
                      <span className={`badge ${t.estado === 'RESUELTO' || t.estado === 'FACTURADO' ? 'badge-success' : 'badge-warning'}`}>
                        {t.estado}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        {t.estado !== 'RESUELTO' && t.estado !== 'FACTURADO' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={async () => {
                              await api.actualizarTicketMsp(t.id, { estado: 'RESUELTO' });
                              showSuccess('Ticket marcado como resuelto');
                              await cargarTodo();
                            }}
                          >
                            Resolver
                          </button>
                        )}
                        {t.estado === 'RESUELTO' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={async () => {
                              await api.actualizarTicketMsp(t.id, { estado: 'FACTURADO' });
                              showSuccess('Ticket marcado como facturado');
                              await cargarTodo();
                            }}
                          >
                            Facturar
                          </button>
                        )}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await api.eliminarTicketMsp(t.id);
                            await cargarTodo();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <h2 className="mb-2 flex items-center gap-2"><Cpu size={20} className="text-sky-400" /> Servidor MCP (Model Context Protocol) Integrado</h2>
          <p className="text-secondary text-sm mb-4">
            Conecta asistentes de IA (Claude, Gemini, Cursor) directamente a Datrah Core ERP mediante JSON-RPC 2.0 sin costos adicionales ni servicios de pago.
          </p>
          <div className="grid-stats mb-4">
            <div className="card-stat">
              <span className="card-stat-label">Protocolo</span>
              <div className="text-white font-semibold mt-1">{mcpInfo?.protocol || 'MCP JSON-RPC 2.0'}</div>
            </div>
            <div className="card-stat">
              <span className="card-stat-label">Servidor</span>
              <div className="text-sky-400 font-semibold mt-1">{mcpInfo?.serverName || 'datrah-core-erp-mcp'}</div>
            </div>
            <div className="card-stat">
              <span className="card-stat-label">Endpoint</span>
              <div className="text-success font-mono text-sm mt-1">POST /api/mcp</div>
            </div>
          </div>
          <div className="bg-black/30 border border-white/10 rounded-xl p-4 text-sm text-white/80">
            <p className="font-semibold text-white mb-2">Herramientas MCP disponibles:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><code>consultar_resumen_financiero</code>: Ingresos, egresos, saldo neto y CxC/CxP.</li>
              <li><code>consultar_proyeccion_flujo_caja</code>: Proyección de liquidez a 30, 60 y 90 días.</li>
              <li><code>consultar_f29_mensual</code>: Cálculo de IVA Débito, IVA Crédito y monto F29.</li>
              <li><code>listar_productos_bajo_stock</code>: Alertas de reposición de inventario.</li>
              <li><code>listar_contratos_msp</code>: Contratos recurrentes y próximas fechas de cobro.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Modal Nuevo Contrato */}
      {showContratoModal && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-md">
            <div className="flex-between-center mb-4">
              <h2>Nuevo Contrato Recurrente</h2>
              <button className="btn btn-secondary" onClick={() => setShowContratoModal(false)}>Cerrar</button>
            </div>
            <form onSubmit={handleCrearContrato} className="flex flex-col gap-4">
              <div className="form-group">
                <label>Cliente *</label>
                <CustomSelect
                  value={cClienteId}
                  onChange={setCClienteId}
                  options={clientes.map((cl) => ({ value: String(cl.id), label: cl.nombre }))}
                  placeholder="Seleccionar cliente..."
                />
              </div>
              <div className="form-group">
                <label>Nombre del Plan / Servicio *</label>
                <input className="form-control" value={cPlan} onChange={(e) => setCPlan(e.target.value)} placeholder="Ej: Soporte Mensual TI / Contabilidad PyME" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="form-group">
                  <label>Monto Mensual ($) *</label>
                  <input type="number" min={1} className="form-control" value={cMonto} onChange={(e) => setCMonto(Number(e.target.value))} required />
                </div>
                <div className="form-group">
                  <label>Frecuencia</label>
                  <select className="form-control" value={cFrecuencia} onChange={(e) => setCFrecuencia(e.target.value as any)}>
                    <option value="MENSUAL">Mensual</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="ANUAL">Anual</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Día de Cobro (1-28)</label>
                <input type="number" min={1} max={28} className="form-control" value={cDia} onChange={(e) => setCDia(Number(e.target.value))} />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea className="form-control" rows={2} value={cDesc} onChange={(e) => setCDesc(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3 mt-2">
                <button type="button" className="btn btn-secondary" onClick={() => setShowContratoModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Guardar Contrato</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nuevo Ticket */}
      {showTicketModal && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-md">
            <div className="flex-between-center mb-4">
              <h2>Nuevo Ticket de Soporte</h2>
              <button className="btn btn-secondary" onClick={() => setShowTicketModal(false)}>Cerrar</button>
            </div>
            <form onSubmit={handleCrearTicket} className="flex flex-col gap-4">
              <div className="form-group">
                <label>Cliente *</label>
                <CustomSelect
                  value={tClienteId}
                  onChange={setTClienteId}
                  options={clientes.map((cl) => ({ value: String(cl.id), label: cl.nombre }))}
                  placeholder="Seleccionar cliente..."
                />
              </div>
              <div className="form-group">
                <label>Título del Requerimiento *</label>
                <input className="form-control" value={tTitulo} onChange={(e) => setTTitulo(e.target.value)} placeholder="Ej: Configuración de servidor o cierre tributario" required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="form-group">
                  <label>Prioridad</label>
                  <select className="form-control" value={tPrioridad} onChange={(e) => setTPrioridad(e.target.value as any)}>
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                    <option value="CRITICA">Crítica</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Horas</label>
                  <input type="number" step="0.5" min={0} className="form-control" value={tHoras} onChange={(e) => setTHoras(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label>Tarifa/Hora ($)</label>
                  <input type="number" min={0} className="form-control" value={tTarifa} onChange={(e) => setTTarifa(Number(e.target.value))} />
                </div>
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea className="form-control" rows={2} value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3 mt-2">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTicketModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Crear Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
