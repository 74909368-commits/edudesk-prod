import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

export default function DashboardDirectivo() {
  const { usuario } = useAuth()
  const [metricas, setMetricas] = useState(null)
  const [tickets, setTickets] = useState([])

  useEffect(() => {
    Promise.all([
      api.get('/tickets/metricas'),
      api.get('/tickets')
    ]).then(([resM, resT]) => {
      setMetricas(resM.data)
      setTickets(resT.data)
    }).catch(console.error)
  }, [])

  const resueltos = tickets.filter(t => t.estado === 'Resuelto' || t.estado === 'Cerrado')
  const tiempoProm = resueltos.length > 0
    ? Math.round(resueltos.reduce((a, t) => a + (new Date(t.actualizadoEn) - new Date(t.creadoEn)), 0) / resueltos.length / 36e5)
    : null

  const plataformaTop = metricas?.porPlataforma
    ?.sort((a, b) => b._count.plataforma - a._count.plataforma)
    ?.[0]

  const ultimos = [...tickets].sort((a, b) => new Date(b.creadoEn) - new Date(a.creadoEn)).slice(0, 10)

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Dashboard" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h1 className="text-lg font-bold text-gray-900">Dashboard Institucional</h1>
          <p className="text-xs text-gray-400 mt-0.5">Metricas generales del soporte tecnico</p>
        </div>
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-3xl font-bold text-blue-900">{metricas?.total || 0}</div>
              <div className="text-xs text-gray-500 mt-1">Total Tickets</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-3xl font-bold text-green-600">{resueltos.length}</div>
              <div className="text-xs text-gray-500 mt-1">Resueltos/Cerrados</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-3xl font-bold text-amber-600">{tiempoProm ? tiempoProm + 'h' : '-'}</div>
              <div className="text-xs text-gray-500 mt-1">Tiempo promedio</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-3xl font-bold text-red-600">{metricas?.enAlerta || 0}</div>
              <div className="text-xs text-gray-500 mt-1">En alerta (+48h)</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Tickets por estado</h2>
              <div className="space-y-2">
                {metricas?.porEstado?.map(e => {
                  const total = metricas.total || 1
                  const pct = Math.round(e._count.estado / total * 100)
                  const colores = { Abierto: 'bg-red-500', 'En Proceso': 'bg-yellow-500', 'En Espera': 'bg-orange-500', Resuelto: 'bg-green-500', Cerrado: 'bg-gray-500' }
                  return (
                    <div key={e.estado}>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{e.estado}</span>
                        <span>{e._count.estado} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className={'h-2 rounded-full ' + (colores[e.estado] || 'bg-blue-500')} style={{ width: pct + '%' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Distribucion por plataforma</h2>
              {plataformaTop && (
                <p className="text-xs text-gray-500 mb-3">Plataforma con mas incidencias: <span className="font-bold text-blue-900">{plataformaTop.plataforma}</span> ({plataformaTop._count.plataforma} tickets)</p>
              )}
              <div className="space-y-2">
                {metricas?.porPlataforma?.sort((a, b) => b._count.plataforma - a._count.plataforma).slice(0, 6).map(p => {
                  const total = metricas.total || 1
                  const pct = Math.round(p._count.plataforma / total * 100)
                  return (
                    <div key={p.plataforma}>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{p.plataforma}</span>
                        <span>{p._count.plataforma}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full bg-blue-500" style={{ width: pct + '%' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-bold text-gray-700 mb-3">Ultimos tickets</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500">
                    <th className="text-left py-2 pr-3">Ticket</th>
                    <th className="text-left py-2 pr-3">Plataforma</th>
                    <th className="text-left py-2 pr-3">Estado</th>
                    <th className="text-left py-2 pr-3">Alumno</th>
                    <th className="text-right py-2">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {ultimos.map(t => (
                    <tr key={t.id} className="border-b border-gray-50">
                      <td className="py-2 pr-3 font-medium text-gray-900">{t.numero}</td>
                      <td className="py-2 pr-3 text-gray-600">{t.plataforma}</td>
                      <td className="py-2 pr-3">
                        <span className={'text-xs px-1.5 py-0.5 rounded-full font-medium ' + ({
                          Abierto: 'bg-red-100 text-red-700', 'En Proceso': 'bg-yellow-100 text-yellow-700',
                          'En Espera': 'bg-orange-100 text-orange-700', Resuelto: 'bg-green-100 text-green-700',
                          Cerrado: 'bg-gray-100 text-gray-600'
                        }[t.estado] || '')}>{t.estado}</span>
                      </td>
                      <td className="py-2 pr-3 text-gray-600">{t.alumno?.nombre}</td>
                      <td className="py-2 text-right text-gray-400">{new Date(t.creadoEn).toLocaleDateString('es-PE')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
