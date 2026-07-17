import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const PRIORIDADES = ['Alta', 'Media', 'Baja']

export default function AdminTipos() {
  const { usuario } = useAuth()
  const [tipos, setTipos] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ nombre: '', categoria: '', prioridad: 'Media' })
  const [editId, setEditId] = useState(null)
  const [recurrentes, setRecurrentes] = useState([])

  const cargar = async () => {
    const res = await api.get('/tipos')
    setTipos(res.data)
    const rec = await api.get('/tipos/recurrencia')
    setRecurrentes(rec.data)
  }

  useEffect(() => { cargar() }, [])

  const handleSubmit = async e => {
    e.preventDefault()
    if (editId) {
      await api.patch('/tipos/' + editId, form)
    } else {
      await api.post('/tipos', form)
    }
    setShowForm(false); setEditId(null); setForm({ nombre: '', categoria: '', prioridad: 'Media' })
    cargar()
  }

  const editar = (t) => { setForm({ nombre: t.nombre, categoria: t.categoria, prioridad: t.prioridad }); setEditId(t.id); setShowForm(true) }
  const toggleActivo = async (t) => { await api.patch('/tipos/' + t.id, { activo: !t.activo }); cargar() }
  const marcarRecurrente = async (t) => { await api.patch('/tipos/' + t.id, { recurrente: true }); cargar() }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Tipos de Incidencia" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Tipos de Incidencia</h1>
            <p className="text-xs text-gray-400 mt-0.5">Gestiona los tipos de incidencia y sus prioridades</p>
          </div>
          <button onClick={() => { setShowForm(true); setEditId(null); setForm({ nombre: '', categoria: '', prioridad: 'Media' }) }}
            className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
            + Nuevo tipo
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-6">

          {showForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">{editId ? 'Editar tipo' : 'Nuevo tipo de incidencia'}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                    <input name="nombre" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Categoria *</label>
                    <input name="categoria" value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} required
                      placeholder="Ej: Acceso Plataforma"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Prioridad *</label>
                    <select name="prioridad" value={form.prioridad} onChange={e => setForm({ ...form, prioridad: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {PRIORIDADES.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="bg-blue-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
                    {editId ? 'Guardar' : 'Crear tipo'}
                  </button>
                  <button type="button" onClick={() => { setShowForm(false); setEditId(null) }}
                    className="border border-gray-300 text-gray-600 px-6 py-2 rounded-lg text-sm hover:bg-gray-50 transition">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          )}

          {recurrentes.length > 0 && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mb-6">
              <h3 className="text-sm font-bold text-purple-900 mb-2">Posibles incidencias recurrentes</h3>
              <p className="text-xs text-purple-700 mb-3">Estos tipos tienen 3 o mas tickets registrados. Marcalos como recurrentes para priorizarlos.</p>
              {recurrentes.map(r => (
                <div key={r.id} className="flex justify-between items-center bg-white rounded-lg p-3 mb-2 border border-purple-100">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{r.nombre}</span>
                    <span className="text-xs text-gray-500 ml-2">({r._count.tickets} tickets)</span>
                  </div>
                  <button onClick={() => marcarRecurrente(r)} className="bg-purple-700 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-purple-800 transition">
                    Marcar como recurrente
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">Nombre</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">Categoria</th>
                    <th className="text-center px-4 py-3 text-gray-600 font-medium">Prioridad</th>
                    <th className="text-center px-4 py-3 text-gray-600 font-medium">Estado</th>
                    <th className="text-center px-4 py-3 text-gray-600 font-medium">Recurrente</th>
                    <th className="text-right px-4 py-3 text-gray-600 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tipos.map(t => (
                    <tr key={t.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3 font-medium text-gray-900">{t.nombre}</td>
                      <td className="px-4 py-3 text-gray-500">{t.categoria}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (
                          t.prioridad === 'Alta' ? 'bg-red-100 text-red-700' :
                          t.prioridad === 'Media' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                        )}>{t.prioridad}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (t.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                          {t.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {t.recurrente ? <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">Recurrente</span> : <span className="text-xs text-gray-300">-</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => editar(t)} className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-3">Editar</button>
                        {!t.recurrente && <button onClick={() => marcarRecurrente(t)} className="text-purple-600 hover:text-purple-800 text-xs font-medium mr-3" title="3+ tickets iguales">Recurrente</button>}
                        <button onClick={() => toggleActivo(t)} className={'text-xs font-medium ' + (t.activo ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800')}>
                          {t.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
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
