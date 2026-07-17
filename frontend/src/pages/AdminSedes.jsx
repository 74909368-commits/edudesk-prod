import { useState, useEffect } from 'react'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

export default function AdminSedes() {
  const [sedes, setSedes] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ nombre: '', direccion: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const cargar = async () => {
    try {
      const res = await api.get('/sedes')
      setSedes(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { cargar() }, [])

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const resetForm = () => {
    setForm({ nombre: '', direccion: '' })
    setEditId(null)
    setShowForm(false)
    setError('')
    setSuccess('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!form.nombre.trim()) { setError('El nombre es requerido'); return }
    try {
      if (editId) {
        await api.patch('/sedes/' + editId, form)
        setSuccess('Sede actualizada correctamente')
      } else {
        await api.post('/sedes', form)
        setSuccess('Sede creada correctamente')
      }
      resetForm()
      cargar()
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar')
    }
  }

  const editar = s => {
    setForm({ nombre: s.nombre, direccion: s.direccion || '' })
    setEditId(s.id)
    setShowForm(true)
    setError('')
    setSuccess('')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Sedes" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-blue-900 text-white px-6 py-3 shadow flex justify-between items-center">
          <span className="font-semibold text-sm">Administracion de Sedes</span>
        </div>
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-xl font-bold text-blue-900">Sedes</h1>
              <p className="text-sm text-gray-500">Gestiona las sedes del sistema</p>
            </div>
            <button onClick={() => { resetForm(); setShowForm(true) }}
              className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
              + Nueva sede
            </button>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-2 mb-4">{error}</div>}
          {success && <div className="bg-green-50 border border-green-200 text-green-600 text-sm rounded-lg px-4 py-2 mb-4">{success}</div>}

          {showForm && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">{editId ? 'Editar Sede' : 'Nueva Sede'}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                    <input name="nombre" value={form.nombre} onChange={handleChange} required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Direccion</label>
                    <input name="direccion" value={form.direccion} onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="bg-blue-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
                    {editId ? 'Guardar cambios' : 'Crear sede'}
                  </button>
                  <button type="button" onClick={resetForm}
                    className="border border-gray-300 text-gray-600 px-6 py-2 rounded-lg text-sm hover:bg-gray-50 transition">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">#</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Nombre</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Direccion</th>
                  <th className="text-center px-4 py-3 text-gray-600 font-medium">Estado</th>
                  <th className="text-right px-4 py-3 text-gray-600 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sedes.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{s.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{s.nombre}</td>
                    <td className="px-4 py-3 text-gray-500">{s.direccion || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {s.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => editar(s)} className="text-blue-600 hover:text-blue-800 text-xs font-medium">Editar</button>
                    </td>
                  </tr>
                ))}
                {sedes.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No hay sedes registradas</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
