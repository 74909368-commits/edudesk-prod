import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const labelsAccion = {
  crear_tickets: 'Crear tickets',
  ver_mis_tickets: 'Ver mis tickets',
  gestionar_tickets: 'Gestionar tickets (IT)',
  ver_dashboard: 'Ver dashboard',
  gestionar_usuarios: 'Gestionar usuarios',
  ver_historial: 'Ver historial por alumno',
  prioridad_alta: 'Prioridad alta',
}

const roles = ['admin', 'soporte', 'directivo', 'docente', 'padre', 'estudiante']
const labelsRol = { admin: 'Admin', soporte: 'Soporte Tecnico', directivo: 'Directivo', docente: 'Docente', padre: 'Padre de Familia', estudiante: 'Estudiante' }
const descRol = {
  admin: 'Acceso total al sistema',
  soporte: 'Gestiona tickets y usuarios',
  directivo: 'Visitas dashboard, crea tickets prioritarios',
  docente: 'Crea tickets para su curso',
  padre: 'Crea tickets para sus hijos',
  estudiante: 'Crea tickets, ve sus casos'
}

export default function GestionPermisos() {
  const { usuario } = useAuth()
  const [permisos, setPermisos] = useState([])
  const [guardando, setGuardando] = useState(false)
  const [exito, setExito] = useState('')
  const [error, setError] = useState('')
  const [confirmModal, setConfirmModal] = useState(null)

  const cargarPermisos = async () => {
    try {
      const res = await api.get('/permisos')
      setPermisos(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { cargarPermisos() }, [])

  const togglePermiso = async (permiso) => {
    setGuardando(true)
    try {
      const res = await api.patch('/permisos/' + permiso.id, { activo: !permiso.activo })
      setPermisos(prev => prev.map(p => p.id === permiso.id ? res.data : p))
    } catch (err) {
      setError('Error al actualizar permiso')
    } finally {
      setGuardando(false)
    }
  }

  const inicializar = () => {
    setConfirmModal({ mensaje: 'Esto reiniciara todos los permisos a sus valores predeterminados. Continuar?', onConfirm: async () => { setConfirmModal(null); try { const res = await api.post('/permisos/inicializar'); setPermisos(res.data.permisos); setExito('Permisos inicializados (' + res.data.cantidad + ' registros)'); } catch (err) { setError('Error al inicializar'); } } })
  }

  const getPermiso = (rol, accion) => permisos.find(p => p.rol === rol && p.accion === accion)
  const acciones = Object.keys(labelsAccion)

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Permisos" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Gestion de Permisos</h1>
            <p className="text-xs text-gray-400 mt-0.5">Define que puede hacer cada rol en el sistema</p>
          </div>
          <button onClick={inicializar} className="border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition">
            Restablecer valores
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
            <h3 className="text-sm font-bold text-blue-900 mb-1">Como funciona</h3>
            <p className="text-xs text-blue-700">Cada <strong>columna</strong> es un rol del sistema. Cada <strong>fila</strong> es una accion. Hace clic en el cuadrado para activar (verde) o desactivar (gris) ese permiso para ese rol. Los cambios son inmediatos.</p>
          </div>
          {exito && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3 mb-4">{exito}</div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3 mb-4">{error}</div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-gray-600 font-medium text-xs uppercase tracking-wider">Accion</th>
                    {roles.map(r => (
                      <th key={r} className="text-center px-3 py-3">
                        <div className="text-xs font-bold text-gray-700">{labelsRol[r]}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5 leading-tight">{descRol[r]}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {acciones.map(accion => (
                    <tr key={accion} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3 font-medium text-gray-900">{labelsAccion[accion]}</td>
                      {roles.map(rol => {
                        const p = getPermiso(rol, accion)
                        return (
                          <td key={rol} className="text-center px-3 py-3">
                            <button
                              onClick={() => togglePermiso(p)}
                              disabled={guardando || !p}
                              className={'w-8 h-8 rounded-lg transition-all border-2 ' + (
                                p?.activo
                                  ? 'bg-green-500 border-green-500 hover:bg-green-600'
                                  : 'bg-white border-gray-300 hover:border-gray-400'
                              )}
                              title={(p?.activo ? 'Desactivar' : 'Activar') + ' ' + labelsAccion[accion] + ' para ' + labelsRol[rol]}
                            >
                              {p?.activo && <span className="text-white text-sm font-bold">V</span>}
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-400">
            <p>Los cambios se aplican inmediatamente. Al marcar o desmarcar un permiso, los usuarios con ese rol veran limitado o ampliado su acceso.</p>
          </div>
        </div>
      </div>

      {confirmModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 text-center">
            <p className="text-sm text-gray-700 mb-5">{confirmModal.mensaje}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmModal(null)} className="border border-gray-300 text-gray-600 px-5 py-2 rounded-lg text-sm hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button onClick={confirmModal.onConfirm} className="bg-blue-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
