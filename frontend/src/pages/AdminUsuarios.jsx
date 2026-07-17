import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const ROLES = [
  { value: 'padre', label: 'Padre de Familia', permisos: 'Crear tickets para sus hijos, ver estado de sus tickets' },
  { value: 'docente', label: 'Docente', permisos: 'Crear tickets para alumnos de su curso, ver sus tickets' },
  { value: 'estudiante', label: 'Estudiante', permisos: 'Crear tickets, ver sus tickets' },
  { value: 'directivo', label: 'Directivo', permisos: 'Crear tickets con prioridad alta, ver dashboard' },
  { value: 'soporte', label: 'Soporte Técnico', permisos: 'Gestionar tickets de su sede asignada, dashboard' },
  { value: 'jefe_soporte', label: 'Jefe de Soporte', permisos: 'Gestionar todos los tickets y sedes de su región asignada, dashboard regional' },
  { value: 'admin', label: 'Supervisor de Sistema', permisos: 'Acceso total y configuración de todas las regiones y sedes' },
]

export default function AdminUsuarios() {
  const { usuario } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [cursos, setCursos] = useState([])
  const [sedes, setSedes] = useState([])
  const uniqueRegiones = [...new Set(sedes.map(s => s.region).filter(Boolean))]
  const [filtroRol, setFiltroRol] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    nombre: '', correo: '', password: '', rol: '', grado: '', seccion: '', cursoId: '', sedeId: '', region: '', preguntaSeguridad: '', respuestaSeguridad: ''
  })
  const [editId, setEditId] = useState(null)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const cargarUsuarios = async () => {
    try {
      const params = filtroRol ? { rol: filtroRol } : {}
      const res = await api.get('/usuarios', { params })
      setUsuarios(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const cargarCursos = async () => {
    try {
      const res = await api.get('/alumnos/cursos')
      setCursos(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { cargarUsuarios(); cargarCursos(); api.get('/sedes').then(r => setSedes(r.data)).catch(() => {}) }, [filtroRol])

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const resetForm = () => {
    setForm({ nombre: '', correo: '', password: '', rol: '', grado: '', seccion: '', cursoId: '', sedeId: '', region: '', preguntaSeguridad: '', respuestaSeguridad: '' })
    setEditId(null)
    setShowForm(false)
    setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setExito('')
    try {
      if (editId) {
        const payload = { ...form }
        if (!payload.password) delete payload.password
        await api.patch(`/usuarios/${editId}`, payload)
        setExito('Usuario actualizado correctamente')
      } else {
        await api.post('/usuarios', form)
        setExito('Usuario creado correctamente')
      }
      resetForm()
      cargarUsuarios()
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar usuario')
    }
  }

  const editar = (u) => {
    setForm({
      nombre: u.nombre, correo: u.correo, password: '',
      rol: u.rol, grado: u.grado || '', seccion: u.seccion || '',
      cursoId: u.cursoId ? String(u.cursoId) : '', sedeId: u.sedeId ? String(u.sedeId) : '',
      region: u.region || '',
      preguntaSeguridad: u.preguntaSeguridad || '', respuestaSeguridad: u.respuestaSeguridad || ''
    })
    setEditId(u.id)
    setShowForm(true)
  }

  const toggleActivo = async (u) => {
    try {
      await api.patch(`/usuarios/${u.id}`, { activo: !u.activo })
      cargarUsuarios()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Administracion" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-blue-900 text-white px-6 py-3 shadow">
          <span className="font-semibold text-sm">Administracion de Usuarios</span>
        </div>
        <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-blue-900">Usuarios</h1>
            <p className="text-sm text-gray-500">Gestiona los usuarios del sistema</p>
          </div>
          <button onClick={() => { resetForm(); setShowForm(true) }}
            className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
            + Nuevo usuario
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-2 mb-4">{error}</div>
        )}
        {exito && (
          <div className="bg-green-50 border border-green-200 text-green-600 text-sm rounded-lg px-4 py-2 mb-4">{exito}</div>
        )}

        {showForm && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-blue-900 mb-4">{editId ? 'Editar usuario' : 'Nuevo usuario'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                  <input name="nombre" value={form.nombre} onChange={handleChange} required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correo *</label>
                  <input name="correo" type="email" value={form.correo} onChange={handleChange} required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {editId ? 'Contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}
                  </label>
                  <input name="password" type="password" value={form.password} onChange={handleChange}
                    required={!editId} minLength={6}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
                  <select name="rol" value={form.rol} onChange={handleChange} required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccionar...</option>
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  {form.rol && (
                    <div className="mt-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                      <div className="text-xs font-medium text-blue-800">Permisos de {ROLES.find(r => r.value === form.rol)?.label}:</div>
                      <div className="text-xs text-blue-600 mt-0.5">{ROLES.find(r => r.value === form.rol)?.permisos}</div>
                      <a href="/admin/permisos" onClick={(e) => { e.preventDefault(); window.location.href = '/admin/permisos' }}
                        className="text-xs text-blue-700 underline mt-1 inline-block hover:text-blue-900">
                        Editar permisos de este rol
                      </a>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Grado</label>
                  <select name="grado" value={form.grado} onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-</option>
                    {['1','2','3','4','5','6'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sección</label>
                  <select name="seccion" value={form.seccion} onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-</option>
                    {['A','B'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Curso (para docentes)</label>
                <select name="cursoId" value={form.cursoId} onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-</option>
                    {cursos.map(c => (
                      <option key={c.id} value={c.id}>{c.grado}° {c.seccion} ({c._count.alumnos} alumnos)</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sede</label>
                    <select name="sedeId" value={form.sedeId} onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccionar...</option>
                      {sedes.map(s => (
                        <option key={s.id} value={s.id}>{s.nombre}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Región (Jefe Soporte)</label>
                    <select name="region" value={form.region} onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Ninguna</option>
                      {uniqueRegiones.map(reg => (
                        <option key={reg} value={reg}>{reg}</option>
                      ))}
                      {!uniqueRegiones.includes(form.region) && form.region && (
                        <option value={form.region}>{form.region}</option>
                      )}
                      <option value="Region 1">Region 1</option>
                      <option value="Region 2">Region 2</option>
                    </select>
                  </div>
                </div>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Pregunta de seguridad (para recuperar contraseña)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pregunta</label>
                    <input name="preguntaSeguridad" value={form.preguntaSeguridad} onChange={handleChange}
                      placeholder="Ej: ¿Cuál es el nombre de tu hijo?"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Respuesta</label>
                    <input name="respuestaSeguridad" value={form.respuestaSeguridad} onChange={handleChange}
                      placeholder="Ej: Luis García Torres"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button type="submit"
                  className="bg-blue-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
                  {editId ? 'Guardar cambios' : 'Crear usuario'}
                </button>
                <button type="button" onClick={resetForm}
                  className="border border-gray-300 text-gray-600 px-6 py-2 rounded-lg text-sm hover:bg-gray-50 transition">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex gap-3">
            <select value={filtroRol} onChange={e => setFiltroRol(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Todos los roles</option>
              {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            <span className="text-sm text-gray-500 flex items-center">{usuarios.length} usuario(s)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">Nombre</th>
                  <th className="text-left px-4 py-3">Correo</th>
                  <th className="text-left px-4 py-3">Rol</th>
                  <th className="text-left px-4 py-3">Sede</th>
                  <th className="text-left px-4 py-3">Curso</th>
                  <th className="text-center px-4 py-3">Estado</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {usuarios.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{u.nombre}</div>
                      {u.preguntaSeguridad && (
                        <div className="text-xs text-gray-400 mt-0.5" title={`Respuesta: ${u.respuestaSeguridad}`}>
                          🔒 {u.preguntaSeguridad}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{u.correo}</td>
                    <td className="px-4 py-3">
                      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">
                        {ROLES.find(r => r.value === u.rol)?.label || u.rol}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      <div>{sedes.find(s => s.id === u.sedeId)?.nombre || '-'}</div>
                      {u.region && (
                        <div className="text-[10px] text-gray-400 font-semibold uppercase">{u.region}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {u.rol === 'docente' && u.cursoId ? `${u.grado || ''}° ${u.seccion || ''}` : u.rol === 'estudiante' ? `${u.grado || ''}° ${u.seccion || ''}` : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (u.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                        {u.bloqueadoHasta && new Date(u.bloqueadoHasta) > new Date() && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
                            Bloqueado
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => editar(u)} className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-3">
                        Editar
                      </button>
                      {u.bloqueadoHasta && new Date(u.bloqueadoHasta) > new Date() && (
                        <button onClick={async () => { try { await api.post('/usuarios/' + u.id + '/desbloquear'); cargarUsuarios() } catch(e) { console.error(e) } }}
                          className="text-green-600 hover:text-green-800 text-xs font-medium mr-3">
                          Desbloquear
                        </button>
                      )}
                      <button onClick={() => toggleActivo(u)} className={'text-xs font-medium ' + (u.activo ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800')}>
                        {u.activo ? 'Desactivar' : 'Activar'}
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
