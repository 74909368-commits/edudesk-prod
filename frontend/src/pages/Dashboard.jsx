import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'
import TopNotifications from '../components/TopNotifications'

const PRIO_COLORS = { Alta: '#dc2626', Normal: '#2563eb', Baja: '#16a34a' }
const EST_COLORS = { Abierto: '#dc2626', 'En Proceso': '#f59e0b', 'En Espera': '#f97316', Resuelto: '#22c55e', Cerrado: '#6b7280' }

function DashboardSoporte({ m }) {
  const totalPendientes = m.total - (m.porEstado?.find(e => e.estado === 'Resuelto')?._count?.estado || 0) - (m.porEstado?.find(e => e.estado === 'Cerrado')?._count?.estado || 0)
  const resueltos = (m.porEstado?.find(e => e.estado === 'Resuelto')?._count?.estado || 0) + (m.porEstado?.find(e => e.estado === 'Cerrado')?._count?.estado || 0)
  const tasaResolucion = m.total > 0 ? Math.round((resueltos / m.total) * 100) : 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 font-sans">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-navy">
          <div className="text-3xl font-extrabold text-brand-navy">{m.total}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Total Tickets</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-orange">
          <div className="text-3xl font-extrabold text-brand-orange">{totalPendientes}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Pendientes</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-red-500 animate-pulse">
          <div className="text-3xl font-extrabold text-red-650">{m.enAlerta}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">En Alerta (+48h)</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-lime">
          <div className="text-3xl font-extrabold text-brand-primary">{m.promedioGeneral || 0}h</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Tiempo Prom. Resol.</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-cyan">
          <div className="text-3xl font-extrabold text-brand-navy">{tasaResolucion}%</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Tasa de Resolución</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tickets por Estado</h2>
          <div className="space-y-3">
            {['Abierto', 'En Proceso', 'En Espera', 'Resuelto', 'Cerrado'].map(est => {
              const item = m.porEstado?.find(e => e.estado === est)
              const count = item?._count?.estado || 0
              return (
                <div key={est} className="flex items-center gap-3 text-xs">
                  <span className="w-20 truncate font-semibold text-gray-600">{est}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: (count / m.total) * 100 + '%', backgroundColor: EST_COLORS[est] || '#6b7280' }} />
                  </div>
                  <span className="font-bold w-6 text-right text-brand-navy">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
        
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tickets por Prioridad</h2>
          <div className="space-y-3">
            {m.porPrioridad?.map(p => (
              <div key={p.prioridad} className="flex items-center gap-3 text-xs">
                <span className="w-16 truncate font-semibold text-gray-600">{p.prioridad}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: (p._count.prioridad / m.total) * 100 + '%', backgroundColor: PRIO_COLORS[p.prioridad] || '#6b7280' }} />
                </div>
                <span className="font-bold w-6 text-right text-brand-navy">{p._count.prioridad}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {m.tendencia?.length > 0 && (
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tendencia Mensual</h2>
          <div className="space-y-3">
            {m.tendencia.map(t => {
              const max = Math.max(...m.tendencia.map(x => x.total), 1)
              return (
                <div key={t.mes} className="flex items-center gap-3 text-xs">
                  <span className="w-16 text-gray-500 font-semibold">{t.mes}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3 relative overflow-hidden">
                    <div className="h-full bg-brand-medium rounded-full transition-all duration-500" style={{ width: (t.total / max) * 100 + '%' }} />
                  </div>
                  <span className="font-bold w-8 text-right text-brand-navy">{t.total} <span className="text-[10px] text-gray-400 font-normal">tot</span></span>
                  <span className="text-[10px] bg-brand-lime/20 text-brand-primary px-2 py-0.5 rounded-full font-bold ml-1">{t.resueltos} resueltos</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {m.tiposRecurrentes?.length > 0 && (
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tipos Recurrentes</h2>
          <div className="space-y-3">
            {m.tiposRecurrentes.map(t => (
              <div key={t.id} className="flex items-center gap-3 text-xs">
                <span className="flex-1 truncate font-semibold text-gray-600">{t.nombre}</span>
                <div className="w-24 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className="h-full bg-brand-primary rounded-full transition-all duration-500" style={{ width: Math.min((t._count.tickets / m.tiposRecurrentes[0]._count.tickets) * 100, 100) + '%' }} />
                </div>
                <span className="font-bold w-6 text-right text-brand-navy">{t._count.tickets}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {m.enAlerta > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-4 flex items-center gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <div className="font-bold text-red-800 text-sm">Hay {m.enAlerta} ticket(s) sin atender por más de 48 horas</div>
            <p className="text-xs text-red-600/80 font-medium">Por favor, dirígete al panel operativo de soporte para reasignar o responder cuanto antes.</p>
          </div>
        </div>
      )}
    </div>
  )
}

function DashboardDirectivo({ m }) {
  const totalPendientes = m.total - (m.porEstado?.find(e => e.estado === 'Resuelto')?._count?.estado || 0) - (m.porEstado?.find(e => e.estado === 'Cerrado')?._count?.estado || 0)
  const resueltos = (m.porEstado?.find(e => e.estado === 'Resuelto')?._count?.estado || 0) + (m.porEstado?.find(e => e.estado === 'Cerrado')?._count?.estado || 0)
  const tasaResolucion = m.total > 0 ? Math.round((resueltos / m.total) * 100) : 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 font-sans">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-navy">
          <div className="text-3xl font-extrabold text-brand-navy">{m.total}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Total Tickets</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-orange">
          <div className="text-3xl font-extrabold text-brand-orange">{totalPendientes}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Pendientes</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-red-500 animate-pulse">
          <div className="text-3xl font-extrabold text-red-650">{m.enAlerta}</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">En Alerta (+48h)</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-lime">
          <div className="text-3xl font-extrabold text-brand-primary">{m.promedioGeneral || 0}h</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Tiempo Prom. Resol.</div>
        </div>
        <div className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 border-t-4 border-t-brand-cyan">
          <div className="text-3xl font-extrabold text-brand-navy">{tasaResolucion}%</div>
          <div className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wide">Tasa de Resolución</div>
        </div>
      </div>

      {m.sla?.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-extrabold text-brand-navy uppercase tracking-widest pl-1">SLA de Cumplimiento por Prioridad</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {m.sla.map(s => (
              <div key={s.prioridad} className="bg-white rounded-[20px] shadow-sm p-5 border border-gray-150 relative overflow-hidden">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PRIO_COLORS[s.prioridad] || '#6b7280' }} />
                  <span className="font-bold text-xs text-brand-navy uppercase tracking-wider">{s.prioridad}</span>
                  <span className="text-[10px] text-gray-400 font-bold ml-auto">{s.total} resueltos</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">T. Prom.:</span>
                    <span className="font-extrabold text-brand-navy">{s.promedioHoras} horas</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-gray-50 p-2 rounded-lg text-center text-[10px] font-bold text-gray-600">
                    <div>
                      <div className="text-gray-400 text-[8px] uppercase">≤24h</div>
                      <div>{s.cumplimiento24h}%</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-[8px] uppercase">≤48h</div>
                      <div>{s.cumplimiento48h}%</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-[8px] uppercase font-semibold text-brand-primary">≤72h</div>
                      <div className="text-brand-primary font-bold">{s.cumplimiento72h}%</div>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                    <div className="h-1.5 rounded-full bg-brand-primary" style={{ width: s.cumplimiento48h + '%' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {m.slaPlataforma?.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-extrabold text-brand-navy uppercase tracking-widest pl-1">SLA de Cumplimiento por Plataforma</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {m.slaPlataforma.sort((a, b) => a.promedioHoras - b.promedioHoras).map(s => (
              <div key={s.plataforma} className="bg-white rounded-[20px] shadow-sm p-4.5 border border-gray-150">
                <div className="font-extrabold text-xs text-brand-navy uppercase tracking-wider mb-2">{s.plataforma}</div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-gray-400 font-semibold">Horas prom.:</span> <span className="font-bold text-brand-navy">{s.promedioHoras}h</span></div>
                  <div className="flex justify-between"><span className="text-gray-400 font-semibold">Total cerrados:</span> <span className="font-bold text-brand-navy">{s.total}</span></div>
                  <div className="flex justify-between"><span className="text-gray-400 font-semibold">Cumple ≤48h:</span> <span className="font-bold text-brand-navy">{s.cumplimiento48h}%</span></div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                    <div className="h-1.5 rounded-full transition-all" style={{ width: s.cumplimiento48h + '%', backgroundColor: s.cumplimiento48h >= 80 ? '#A8CF45' : s.cumplimiento48h >= 50 ? '#FF9800' : '#dc2626' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {m.tendencia?.length > 0 && (
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tendencia Mensual</h2>
          <div className="space-y-3">
            {m.tendencia.map(t => {
              const max = Math.max(...m.tendencia.map(x => x.total), 1)
              return (
                <div key={t.mes} className="flex items-center gap-3 text-xs">
                  <span className="w-16 text-gray-500 font-semibold">{t.mes}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3 relative overflow-hidden">
                    <div className="h-full bg-brand-primary rounded-full transition-all duration-500" style={{ width: (t.total / max) * 100 + '%' }} />
                  </div>
                  <span className="font-bold w-8 text-right text-brand-navy">{t.total} <span className="text-[10px] text-gray-400 font-normal">tot</span></span>
                  <span className="text-[10px] bg-brand-lime/20 text-brand-primary px-2 py-0.5 rounded-full font-bold ml-1">{t.resueltos} resueltos</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {m.tiposRecurrentes?.length > 0 && (
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tipos de Incidencia más Recurrentes</h2>
          <div className="space-y-3">
            {m.tiposRecurrentes.map(t => (
              <div key={t.id} className="flex items-center gap-3 text-xs">
                <span className="flex-1 truncate font-semibold text-gray-600">{t.nombre}</span>
                <div className="w-24 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className="h-full bg-brand-medium rounded-full transition-all duration-500" style={{ width: Math.min((t._count.tickets / m.tiposRecurrentes[0]._count.tickets) * 100, 100) + '%' }} />
                </div>
                <span className="font-bold w-6 text-right text-brand-navy">{t._count.tickets}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tickets por Estado</h2>
          <div className="space-y-3">
            {['Abierto', 'En Proceso', 'En Espera', 'Resuelto', 'Cerrado'].map(est => {
              const item = m.porEstado?.find(e => e.estado === est)
              const count = item?._count?.estado || 0
              return (
                <div key={est} className="flex items-center gap-3 text-xs">
                  <span className="w-20 truncate font-semibold text-gray-600">{est}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: (count / m.total) * 100 + '%', backgroundColor: EST_COLORS[est] || '#6b7280' }} />
                  </div>
                  <span className="font-bold w-6 text-right text-brand-navy">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="bg-white rounded-[24px] shadow-sm p-6 border border-gray-150">
          <h2 className="text-xs font-extrabold text-brand-navy mb-4 uppercase tracking-widest">Tickets por Plataforma</h2>
          <div className="space-y-3">
            {m.porPlataforma?.slice(0, 8).map(p => (
              <div key={p.plataforma} className="flex items-center gap-3 text-xs">
                <span className="flex-1 truncate font-semibold text-gray-600">{p.plataforma}</span>
                <div className="w-24 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className="h-full bg-brand-primary rounded-full transition-all duration-500" style={{ width: (p._count.plataforma / m.total) * 100 + '%' }} />
                </div>
                <span className="font-bold w-6 text-right text-brand-navy">{p._count.plataforma}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  )
}

export default function Dashboard() {
  const { usuario } = useAuth()
  const [m, setM] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/tickets/metricas').then(r => setM(r.data)).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Dashboard" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen flex items-center justify-center">
        <p className="text-gray-400">Cargando metricas...</p>
      </div>
    </div>
  )

  const esDirectivo = usuario?.rol === 'directivo'

  return (
    <div className="min-h-screen bg-brand-bg-light flex">
      <Sidebar titulo={esDirectivo ? 'Dashboard Estratégico' : 'Dashboard Operativo'} />
      <TopNotifications />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-6 py-4 shadow flex justify-between items-center border-b border-white/10">
          <span className="font-extrabold text-xs tracking-wider uppercase">{esDirectivo ? 'Panel claro — KPIs & SLA' : 'Panel claro — Métricas'}</span>
          <span className="text-xs font-bold text-brand-navy bg-brand-lime px-3.5 py-1.5 rounded-full shadow-sm">
            {esDirectivo ? 'Vista Estratégica' : 'Vista Operativa'}
          </span>
        </div>
        {esDirectivo ? <DashboardDirectivo m={m} /> : <DashboardSoporte m={m} />}
      </div>
    </div>
  )
}
