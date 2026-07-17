import { useState, useEffect } from 'react'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const ACCIONES = [
  { value: '', label: 'Todas las acciones' },
  { value: 'login_exitoso', label: 'Inicio de sesion' },
  { value: 'cuenta_bloqueada', label: 'Cuenta bloqueada' },
  { value: 'ticket_creado', label: 'Ticket creado' },
  { value: 'ticket_actualizado', label: 'Ticket actualizado' },
  { value: 'ticket_reabierto', label: 'Ticket reabierto' },
  { value: 'reset_contraseña', label: 'Reset de contraseña' },
  { value: 'cuenta_activada', label: 'Cuenta activada' },
]

export default function Auditoria() {
  const [registros, setRegistros] = useState([])
  const [filtro, setFiltro] = useState('')
  const [loading, setLoading] = useState(true)

  const cargar = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filtro) params.accion = filtro
      const res = await api.get('/auditoria', { params })
      setRegistros(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { cargar() }, [filtro])

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Auditoria" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-blue-900 text-white px-6 py-3 shadow">
          <span className="font-semibold text-sm">Auditoria del Sistema</span>
        </div>
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <select value={filtro} onChange={e => setFiltro(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {ACCIONES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
            <span className="text-sm text-gray-500">{registros.length} registro(s)</span>
          </div>

          {loading ? (
            <p className="text-gray-400 text-sm">Cargando...</p>
          ) : registros.length === 0 ? (
            <p className="text-gray-400 text-sm">No hay registros de auditoria.</p>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">Fecha</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">Usuario</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">Rol</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">Accion</th>
                      <th className="text-left px-4 py-3 text-gray-600 font-medium">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {registros.map(r => (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(r.creadoEn).toLocaleString('es-PE')}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">{r.usuario?.nombre}</td>
                        <td className="px-4 py-3">
                          <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">{r.usuario?.rol}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                            {ACCIONES.find(a => a.value === r.accion)?.label || r.accion}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">{r.detalle}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
