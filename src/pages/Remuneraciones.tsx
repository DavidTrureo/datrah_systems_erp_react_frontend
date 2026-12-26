import React, { useEffect, useState } from 'react';
import { api, type LiquidacionSueldo, type Trabajador, type ParametrosRemuneracion } from '../api';
import { formatPeriodoLatino } from '../utils/dateFormat';
import { useToast } from '../context/ToastContext';
import { CustomSelect } from '../components/CustomSelect';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Users,
  FileSpreadsheet,
  PlusCircle,
  CheckCircle2,
  DollarSign,
  Download,
  BookOpen,
  Trash2,
  Briefcase
} from 'lucide-react';

const TASAS_AFP: Record<string, number> = {
  UNO: 10.49,
  MODELO: 10.58,
  PLANVITAL: 11.16,
  HABITAT: 11.27,
  CAPITAL: 11.44,
  CUPRUM: 11.44,
  PROVIDA: 11.45,
};

export default function Remuneraciones() {
  const { showSuccess, showError, showWarning } = useToast();
  const [tab, setTab] = useState<'liquidaciones' | 'trabajadores'>('liquidaciones');
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<LiquidacionSueldo[]>([]);
  const [periodo, setPeriodo] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(true);
  const [showParamsModal, setShowParamsModal] = useState(false);
  const [params, setParams] = useState<ParametrosRemuneracion>({
    periodo: '',
    uf: 38500,
    utm: 67500,
    imm: 500000,
    topeAfpUf: 84.3,
    topeAfcUf: 126.6
  });

  // Modal Trabajador
  const [showTrabModal, setShowTrabModal] = useState(false);
  const [tRut, setTRut] = useState('');
  const [tNombre, setTNombre] = useState('');
  const [tApPat, setTApPat] = useState('');
  const [tApMat, setTApMat] = useState('');
  const [tCargo, setTCargo] = useState('');
  const [tContrato, setTContrato] = useState<'INDEFINIDO' | 'PLAZO_FIJO' | 'HONORARIOS'>('INDEFINIDO');
  const [tSueldoBase, setTSueldoBase] = useState<number>(550000);
  const [tGratificacion, setTGratificacion] = useState(true);
  const [tAfp, setTAfp] = useState('MODELO');
  const [tTasaAfp, setTTasaAfp] = useState<number>(10.58);
  const [tSalud, setTSalud] = useState('FONASA');
  const [tPorcSalud, setTPorcSalud] = useState<number>(7);
  const [tColacion, setTColacion] = useState<number>(40000);
  const [tMovilizacion, setTMovilizacion] = useState<number>(40000);

  // Modal Liquidación
  const [showLiqModal, setShowLiqModal] = useState(false);
  const [lTrabId, setLTrabId] = useState('');
  const [lDias, setLDias] = useState<number>(30);
  const [lHorasExtra, setLHorasExtra] = useState<number>(0);
  const [lBonos, setLBonos] = useState<number>(0);
  const [lOtrosDesc, setLOtrosDesc] = useState<number>(0);

  useEffect(() => {
    cargarDatos();
  }, [periodo]);

  async function cargarDatos() {
    setLoading(true);
    try {
      const [trRes, liqRes, pRes] = await Promise.all([
        api.getTrabajadores(),
        api.getLiquidaciones(periodo),
        api.getParametrosRemuneracion(periodo).catch(() => null)
      ]);
      setTrabajadores(trRes);
      setLiquidaciones(liqRes);
      if (pRes) setParams(pRes);
    } catch {
      showError('Error al cargar módulo de Remuneraciones');
    } finally {
      setLoading(false);
    }
  }

  const activos = trabajadores.filter((t) => t.activo);
  const totalLiquidoMes = liquidaciones.reduce((a, l) => a + Number(l.sueldoLiquido || 0), 0);
  const totalLeyesSociales = liquidaciones.reduce(
    (a, l) => a + Number(l.descuentoAfp || 0) + Number(l.descuentoSalud || 0) + Number(l.descuentoAfc || 0) + Number(l.impuestoUnico || 0),
    0
  );
  const pendientesPago = liquidaciones.filter((l) => l.estado !== 'PAGADA').length;

  const descargarPdfLiquidacion = (l: LiquidacionSueldo) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('LIQUIDACIÓN DE SUELDO', 14, 18);
    doc.setFontSize(10);
    doc.text(`Datrah Core ERP | Período: ${l.periodo}`, 14, 25);
    doc.text(`Trabajador: ${l.trabajador.nombre} ${l.trabajador.apellidoPaterno} ${l.trabajador.apellidoMaterno || ''}`, 14, 32);
    doc.text(`RUT: ${l.trabajador.rut} | Cargo: ${l.trabajador.cargo} | Días Trabajados: ${l.diasTrabajados}`, 14, 38);

    autoTable(doc, {
      startY: 45,
      head: [['Haberes', 'Monto ($)', 'Descuentos', 'Monto ($)']],
      body: [
        ['Sueldo Base Proporcional', Number(l.sueldoBaseCalculado).toLocaleString('es-CL'), `AFP (${l.trabajador.afp} ${l.trabajador.tasaAfp}%)`, Number(l.descuentoAfp).toLocaleString('es-CL')],
        ['Gratificación Legal', Number(l.gratificacion).toLocaleString('es-CL'), `Salud (${l.trabajador.salud} ${l.trabajador.porcentajeSalud}%)`, Number(l.descuentoSalud).toLocaleString('es-CL')],
        ['Horas Extra / Bonos', (Number(l.horasExtra) + Number(l.bonos)).toLocaleString('es-CL'), 'Seguro Cesantía (AFC)', Number(l.descuentoAfc).toLocaleString('es-CL')],
        ['Colación + Movilización', (Number(l.colacion) + Number(l.movilizacion)).toLocaleString('es-CL'), 'Impuesto Único + Otros', (Number(l.impuestoUnico) + Number(l.otrosDescuentos)).toLocaleString('es-CL')],
        ['TOTAL HABERES', Number(l.totalHaberes).toLocaleString('es-CL'), 'TOTAL DESCUENTOS', Number(l.totalDescuentos).toLocaleString('es-CL')],
      ],
    });

    const finalY = (doc as any).lastAutoTable.finalY + 12;
    doc.setFontSize(13);
    doc.text(`SUELDO LÍQUIDO A PAGAR: $${Number(l.sueldoLiquido).toLocaleString('es-CL')}`, 14, finalY);
    doc.setFontSize(9);
    doc.text('Recibí conforme el saldo líquido indicado en la presente liquidación.', 14, finalY + 18);
    doc.line(14, finalY + 34, 80, finalY + 34);
    doc.text('Firma Trabajador', 14, finalY + 39);
    doc.save(`liquidacion_${l.trabajador.rut}_${l.periodo}.pdf`);
  };

  const handleCrearTrabajador = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tRut.trim() || !tNombre.trim() || !tApPat.trim() || !tCargo.trim()) {
      showWarning('Completa los campos obligatorios del trabajador.');
      return;
    }
    try {
      await api.crearTrabajador({
        rut: tRut.trim(),
        nombre: tNombre.trim(),
        apellidoPaterno: tApPat.trim(),
        apellidoMaterno: tApMat.trim(),
        cargo: tCargo.trim(),
        tipoContrato: tContrato,
        sueldoBase: tSueldoBase,
        gratificacionLegal: tGratificacion,
        afp: tAfp,
        tasaAfp: tTasaAfp,
        salud: tSalud,
        porcentajeSalud: tPorcSalud,
        colacion: tColacion,
        movilizacion: tMovilizacion,
      });
      showSuccess('Trabajador registrado correctamente');
      setShowTrabModal(false);
      setTRut(''); setTNombre(''); setTApPat(''); setTApMat(''); setTCargo('');
      await cargarDatos();
    } catch (err: any) {
      showError(err.message || 'Error al registrar trabajador');
    }
  };

  const handleGenerarLiquidacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTrabId) {
      showWarning('Selecciona un trabajador.');
      return;
    }
    try {
      await api.generarLiquidacion({
        trabajadorId: Number(lTrabId),
        periodo,
        diasTrabajados: lDias,
        horasExtra: lHorasExtra,
        bonos: lBonos,
        otrosDescuentos: lOtrosDesc,
      });
      showSuccess('Liquidación generada correctamente');
      setShowLiqModal(false);
      setLHorasExtra(0); setLBonos(0); setLOtrosDesc(0);
      await cargarDatos();
    } catch (err: any) {
      showError(err.message || 'Error al generar liquidación');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="text-sky-400" size={24} /> Remuneraciones &amp; Liquidaciones
          </h1>
          <p className="text-secondary text-sm">
            Cálculo de sueldos, AFP, Salud, AFC, generación de PDF, exportación LRE y centralización contable.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className="form-control w-44"
          />
          <button
            className="btn btn-secondary flex items-center gap-2"
            onClick={() => setShowParamsModal(true)}
          >
            Parámetros UF/UTM
          </button>
          <button
            className="btn btn-secondary flex items-center gap-2"
            onClick={() => api.descargarPreviredTxt(periodo).catch(() => showError('Error al exportar Previred'))}
          >
            <Download size={16} /> Previred
          </button>
          <button
            className="btn btn-secondary flex items-center gap-2"
            onClick={() => api.descargarLreCsv(periodo).catch(() => showError('Error al exportar LRE'))}
          >
            <FileSpreadsheet size={16} /> LRE (CSV)
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-stats mb-6">
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Trabajadores Activos</span>
            <div className="card-stat-icon icon-blue"><Users size={20} /></div>
          </div>
          <div className="card-stat-value text-white">{activos.length}</div>
        </div>
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Nómina Líquida ({formatPeriodoLatino(periodo)})</span>
            <div className="card-stat-icon icon-blue"><DollarSign size={20} /></div>
          </div>
          <div className="card-stat-value text-primary">${totalLiquidoMes.toLocaleString('es-CL')}</div>
        </div>
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Leyes Sociales e Impuestos</span>
            <div className="card-stat-icon icon-warning"><BookOpen size={20} /></div>
          </div>
          <div className="card-stat-value text-warning">${totalLeyesSociales.toLocaleString('es-CL')}</div>
        </div>
        <div className="card-stat">
          <div className="card-stat-header">
            <span className="card-stat-label">Pendientes de Pago</span>
            <div className="card-stat-icon icon-warning"><CheckCircle2 size={20} /></div>
          </div>
          <div className="card-stat-value text-white">{pendientesPago}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="module-tabs-nav mb-5">
        <button className={`btn ${tab === 'liquidaciones' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('liquidaciones')}>
          Liquidaciones del Mes
        </button>
        <button className={`btn ${tab === 'trabajadores' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('trabajadores')}>
          Ficha de Trabajadores ({activos.length})
        </button>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-muted">Cargando remuneraciones...</div>
      ) : tab === 'liquidaciones' ? (
        <div className="card">
          <div className="flex-between-center mb-4">
            <h2>Liquidaciones — Período {formatPeriodoLatino(periodo)}</h2>
            <button className="btn btn-primary flex items-center gap-2" onClick={() => setShowLiqModal(true)}>
              <PlusCircle size={16} /> Generar Liquidación
            </button>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trabajador</th>
                  <th>RUT</th>
                  <th className="text-right">Imponible</th>
                  <th className="text-right">Descuentos</th>
                  <th className="text-right">Sueldo Líquido</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {liquidaciones.length === 0 ? (
                  <tr><td colSpan={7} className="table-empty-row">No hay liquidaciones generadas para {periodo}.</td></tr>
                ) : liquidaciones.map((l) => (
                  <tr key={l.id}>
                    <td className="font-semibold text-white">{l.trabajador.nombre} {l.trabajador.apellidoPaterno}</td>
                    <td>{l.trabajador.rut}</td>
                    <td className="text-right">${Number(l.totalImponible).toLocaleString('es-CL')}</td>
                    <td className="text-right text-danger">-${Number(l.totalDescuentos).toLocaleString('es-CL')}</td>
                    <td className="text-right font-bold text-success">${Number(l.sueldoLiquido).toLocaleString('es-CL')}</td>
                    <td>
                      <span className={`badge ${l.estado === 'PAGADA' ? 'badge-success' : l.estado === 'APROBADA' ? 'badge-info' : 'badge-warning'}`}>
                        {l.estado}
                      </span>
                      {l.centralizada && <span className="badge badge-info ml-1">Contab.</span>}
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <button className="btn btn-secondary btn-sm" title="Descargar Liquidación PDF" onClick={() => descargarPdfLiquidacion(l)}>
                          <Download size={14} /> PDF
                        </button>
                        {l.estado === 'BORRADOR' && (
                          <button className="btn btn-secondary btn-sm" onClick={async () => { await api.aprobarLiquidacion(l.id); showSuccess('Liquidación aprobada'); await cargarDatos(); }}>
                            Aprobar
                          </button>
                        )}
                        {l.estado !== 'PAGADA' && (
                          <button className="btn btn-primary btn-sm" onClick={async () => { await api.pagarLiquidacion(l.id); showSuccess('Liquidación marcada como pagada'); await cargarDatos(); }}>
                            Pagar
                          </button>
                        )}
                        {!l.centralizada && (
                          <button className="btn btn-secondary btn-sm" title="Centralizar asiento en Libro Diario" onClick={async () => { await api.centralizarLiquidacion(l.id); showSuccess('Centralizada en Contabilidad'); await cargarDatos(); }}>
                            Centralizar
                          </button>
                        )}
                        <button className="btn btn-danger btn-sm" onClick={async () => { await api.eliminarLiquidacion(l.id); await cargarDatos(); }}>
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
          <div className="flex-between-center mb-4">
            <h2>Trabajadores Registrados</h2>
            <button className="btn btn-primary flex items-center gap-2" onClick={() => setShowTrabModal(true)}>
              <PlusCircle size={16} /> Nuevo Trabajador
            </button>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>RUT</th>
                  <th>Nombre</th>
                  <th>Cargo</th>
                  <th>Contrato</th>
                  <th>AFP / Salud</th>
                  <th className="text-right">Sueldo Base</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {trabajadores.length === 0 ? (
                  <tr><td colSpan={7} className="table-empty-row">No hay trabajadores registrados.</td></tr>
                ) : trabajadores.map((t) => (
                  <tr key={t.id}>
                    <td>{t.rut}</td>
                    <td className="font-semibold text-white">{t.nombre} {t.apellidoPaterno}</td>
                    <td>{t.cargo}</td>
                    <td><span className="badge badge-info">{t.tipoContrato}</span></td>
                    <td className="text-xs">{t.afp} ({t.tasaAfp}%) / {t.salud} ({t.porcentajeSalud}%)</td>
                    <td className="text-right font-bold text-primary">${Number(t.sueldoBase).toLocaleString('es-CL')}</td>
                    <td><span className={`badge ${t.activo ? 'badge-success' : 'badge-danger'}`}>{t.activo ? 'ACTIVO' : 'INACTIVO'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Trabajador */}
      {showTrabModal && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-md max-w-xl">
            <div className="flex-between-center mb-4">
              <h2>Registrar Trabajador</h2>
              <button className="btn btn-secondary" onClick={() => setShowTrabModal(false)}>Cerrar</button>
            </div>
            <form onSubmit={handleCrearTrabajador} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input className="form-control" placeholder="RUT (ej: 18.456.789-K) *" value={tRut} onChange={(e) => setTRut(e.target.value)} required />
              <input className="form-control" placeholder="Cargo *" value={tCargo} onChange={(e) => setTCargo(e.target.value)} required />
              <input className="form-control" placeholder="Nombres *" value={tNombre} onChange={(e) => setTNombre(e.target.value)} required />
              <input className="form-control" placeholder="Apellido Paterno *" value={tApPat} onChange={(e) => setTApPat(e.target.value)} required />
              <input className="form-control" placeholder="Apellido Materno" value={tApMat} onChange={(e) => setTApMat(e.target.value)} />
              <select className="form-control" value={tContrato} onChange={(e) => setTContrato(e.target.value as any)}>
                <option value="INDEFINIDO">Contrato Indefinido</option>
                <option value="PLAZO_FIJO">Plazo Fijo</option>
                <option value="HONORARIOS">Honorarios</option>
              </select>
              <div>
                <label className="text-xs text-muted">Sueldo Base ($)</label>
                <input type="number" className="form-control" value={tSueldoBase} onChange={(e) => setTSueldoBase(Number(e.target.value))} required />
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input type="checkbox" id="grat-chk" checked={tGratificacion} onChange={(e) => setTGratificacion(e.target.checked)} />
                <label htmlFor="grat-chk" className="text-sm">Incluye Gratificación Legal (25%)</label>
              </div>
              <div>
                <label className="text-xs text-muted">AFP</label>
                <select
                  className="form-control"
                  value={tAfp}
                  onChange={(e) => {
                    setTAfp(e.target.value);
                    setTTasaAfp(TASAS_AFP[e.target.value] ?? 11.44);
                  }}
                >
                  {Object.keys(TASAS_AFP).map((a) => <option key={a} value={a}>{a} ({TASAS_AFP[a]}%)</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted">Tasa AFP (%)</label>
                <input type="number" step="0.01" className="form-control" value={tTasaAfp} onChange={(e) => setTTasaAfp(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-muted">Salud</label>
                <select className="form-control" value={tSalud} onChange={(e) => setTSalud(e.target.value)}>
                  <option value="FONASA">FONASA</option>
                  <option value="ISAPRE">ISAPRE</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted">% Salud</label>
                <input type="number" step="0.1" className="form-control" value={tPorcSalud} onChange={(e) => setTPorcSalud(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-muted">Colación ($ no imponible)</label>
                <input type="number" className="form-control" value={tColacion} onChange={(e) => setTColacion(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-muted">Movilización ($ no imponible)</label>
                <input type="number" className="form-control" value={tMovilizacion} onChange={(e) => setTMovilizacion(Number(e.target.value))} />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 mt-2">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTrabModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Guardar Trabajador</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Parámetros Previsionales UF / UTM / IMM */}
      {showParamsModal && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-md">
            <div className="flex-between-center mb-4">
              <h2>Parámetros Previsionales ({formatPeriodoLatino(periodo)})</h2>
              <button className="btn btn-secondary" onClick={() => setShowParamsModal(false)}>Cerrar</button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const saved = await api.guardarParametrosRemuneracion({ ...params, periodo });
                  setParams(saved);
                  showSuccess('Parámetros guardados correctamente');
                  setShowParamsModal(false);
                } catch {
                  showError('Error al guardar parámetros');
                }
              }}
              className="grid grid-cols-2 gap-3"
            >
              <div>
                <label className="text-xs text-muted">Valor UF ($)</label>
                <input type="number" step="0.01" className="form-control" value={params.uf} onChange={(e) => setParams({ ...params, uf: Number(e.target.value) })} required />
              </div>
              <div>
                <label className="text-xs text-muted">Valor UTM ($)</label>
                <input type="number" step="0.01" className="form-control" value={params.utm} onChange={(e) => setParams({ ...params, utm: Number(e.target.value) })} required />
              </div>
              <div>
                <label className="text-xs text-muted">Sueldo Mínimo IMM ($)</label>
                <input type="number" step="1" className="form-control" value={params.imm} onChange={(e) => setParams({ ...params, imm: Number(e.target.value) })} required />
              </div>
              <div>
                <label className="text-xs text-muted">Tope Imponible AFP (UF)</label>
                <input type="number" step="0.1" className="form-control" value={params.topeAfpUf} onChange={(e) => setParams({ ...params, topeAfpUf: Number(e.target.value) })} required />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-muted">Tope Seguro Cesantía AFC (UF)</label>
                <input type="number" step="0.1" className="form-control" value={params.topeAfcUf} onChange={(e) => setParams({ ...params, topeAfcUf: Number(e.target.value) })} required />
              </div>
              <div className="col-span-2 flex justify-end gap-3 mt-2">
                <button type="button" className="btn btn-secondary" onClick={() => setShowParamsModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Guardar Parámetros</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Generar Liquidación */}
      {showLiqModal && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-md">
            <div className="flex-between-center mb-4">
              <h2>Generar Liquidación ({periodo})</h2>
              <button className="btn btn-secondary" onClick={() => setShowLiqModal(false)}>Cerrar</button>
            </div>
            <form onSubmit={handleGenerarLiquidacion} className="flex flex-col gap-3">
              <div className="form-group">
                <label>Trabajador *</label>
                <CustomSelect
                  value={lTrabId}
                  onChange={setLTrabId}
                  options={activos.map((t) => ({ value: String(t.id), label: `${t.nombre} ${t.apellidoPaterno} (${t.rut})` }))}
                  placeholder="Seleccionar trabajador..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted">Días Trabajados (1-30)</label>
                  <input type="number" min={1} max={30} className="form-control" value={lDias} onChange={(e) => setLDias(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs text-muted">Horas Extra ($)</label>
                  <input type="number" min={0} className="form-control" value={lHorasExtra} onChange={(e) => setLHorasExtra(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs text-muted">Bonos Imponibles ($)</label>
                  <input type="number" min={0} className="form-control" value={lBonos} onChange={(e) => setLBonos(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs text-muted">Anticipos / Otros Desc. ($)</label>
                  <input type="number" min={0} className="form-control" value={lOtrosDesc} onChange={(e) => setLOtrosDesc(Number(e.target.value))} />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-3">
                <button type="button" className="btn btn-secondary" onClick={() => setShowLiqModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Calcular y Generar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
