import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'
import { cachedRequest } from '../utils/cache'
import TopNotifications from '../components/TopNotifications'

const PLATAFORMAS = ['Pearson', 'Voxy', 'Khan Academy', 'ALEKS', 'Beeverso', 'Elesapiens', 'Google Workspace', 'Google Classroom', 'Innova Family']

const esRolEdicion = (rol) => ['admin', 'soporte', 'directivo'].includes(rol)

const textoCurso = (usuario) => {
  if (!usuario?.grado || !usuario?.seccion) return 'Sin aula asignada'
  return `${usuario.grado}° ${usuario.seccion}`
}

export default function NuevoTicket() {
  const { usuario } = useAuth()

  const [alumnos, setAlumnos] = useState([])
  const [alumnoIds, setAlumnoIds] = useState([])
  const [tipos, setTipos] = useState([])
  const [form, setForm] = useState({
    plataforma: '',
    tipoProblema: '',
    tipoIncidenciaId: '',
    descripcion: '',
    prioridad: 'Normal'
  })
  const [enviando, setEnviando] = useState(false)
  const [exito, setExito] = useState(null)
  const [error, setError] = useState('')
  const [cargandoDatos, setCargandoDatos] = useState(true)

  const aplicarSeleccionInicial = (lista) => {
    if (!usuario) return

    if (usuario.rol === 'padre') {
      if (lista.length === 1) {
        setAlumnoIds([lista[0].id])
      } else {
        setAlumnoIds([])
      }
      return
    }

    if (usuario.rol === 'estudiante') {
      const match = lista.find(a => a.nombre.toLowerCase() === (usuario.nombre || '').toLowerCase())
      if (match) {
        setAlumnoIds([match.id])
      } else if (lista.length === 1) {
        setAlumnoIds([lista[0].id])
      } else {
        setAlumnoIds([])
      }
      return
    }

    setAlumnoIds([])
  }

  useEffect(() => {
    if (!usuario) return
    let activo = true

    const cargar = async () => {
      setCargandoDatos(true)
      try {
        const [alumnosData, tiposData] = await Promise.all([
          cachedRequest(async () => {
            const res = await api.get('/alumnos')
            return res.data
          }, `alumnos:list:${usuario?.rol || 'anon'}:${usuario?.id || '0'}:v1`),
          cachedRequest(async () => {
            const res = await api.get('/tipos')
            return res.data
          }, 'tipos:list:v1')
        ])
        if (!activo) return
        setAlumnos(alumnosData)
        setTipos(tiposData)
        aplicarSeleccionInicial(alumnosData)
      } catch (err) {
        if (activo) setError('No se pudieron cargar los datos del formulario')
      } finally {
        if (activo) setCargandoDatos(false)
      }
    }

    cargar()
    return () => {
      activo = false
    }
  }, [usuario?.id, usuario?.rol, usuario?.nombre])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const toggleAlumno = (id) => {
    setAlumnoIds(prev =>
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!usuario) return

    const requiereAlumno = !['docente', 'admin', 'soporte', 'estudiante'].includes(usuario.rol)
    if (requiereAlumno && !alumnoIds.length) {
      setError('Selecciona al menos un alumno')
      return
    }

    setEnviando(true)
    setError('')

    try {
      const payload = {
        plataforma: form.plataforma,
        tipoProblema: form.tipoProblema,
        descripcion: form.descripcion,
        prioridad: form.prioridad,
        tipoIncidenciaId: form.tipoIncidenciaId || undefined
      }

      if (usuario.rol === 'padre' && alumnoIds.length > 1) {
        const res = await api.post('/tickets/multiples', { ...payload, alumnoIds })
        setExito({ numero: res.data.tickets[0].numero, cantidad: res.data.tickets.length, alumno: null })
      } else if (alumnoIds.length === 1) {
        const res = await api.post('/tickets', { ...payload, alumnoId: alumnoIds[0] })
        setExito({ numero: res.data.ticket.numero, cantidad: 1, alumno: res.data.ticket.alumno })
      } else {
        const res = await api.post('/tickets', payload)
        setExito({ numero: res.data.ticket.numero, cantidad: 1, alumno: res.data.ticket.alumno })
      }

      setForm({
        plataforma: '',
        tipoProblema: '',
        tipoIncidenciaId: '',
        descripcion: '',
        prioridad: 'Normal'
      })
      aplicarSeleccionInicial(alumnos)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar el ticket. Intenta nuevamente.')
    } finally {
      setEnviando(false)
    }
  }

  const alumnoSeleccionado = alumnos.filter(a => alumnoIds.includes(a.id))
  const esPadre = usuario?.rol === 'padre'
  const esEstudiante = usuario?.rol === 'estudiante'
  const esDocente = usuario?.rol === 'docente'
  const esAdministrativo = esRolEdicion(usuario?.rol)

  const mostrarAdvertenciaSede = ['padre', 'docente', 'estudiante'].includes(usuario?.rol) && !usuario?.sedeId

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Nuevo Ticket" />
      <TopNotifications />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-6 py-4 shadow flex flex-col gap-1">
          <span className="font-extrabold text-xs tracking-wider uppercase">Nuevo Ticket</span>
          <p className="text-[11px] text-white/80">Formulario guiado y simple para que el usuario solo vea lo necesario.</p>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="bg-white rounded-[28px] shadow-sm border border-gray-100 p-6 lg:p-8">
            <div className="flex flex-col gap-2 mb-6">
              <h1 className="text-2xl font-black text-brand-navy">Reportar incidencia tecnica</h1>
              <p className="text-sm text-gray-500">
                Completa solo lo necesario. La app ya reconoce si eres padre, estudiante o docente y te va llevando paso a paso.
              </p>
            </div>

            {mostrarAdvertenciaSede && (
              <div className="bg-amber-50 border border-amber-200 rounded-[18px] p-4 mb-5 text-sm text-amber-900">
                Tu cuenta no tiene sede asignada. Si ese dato falta, el ticket puede no aparecer en el panel de soporte hasta que se complete el workspace.
              </div>
            )}

            {exito && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
                <div className="text-center">
                  <div className="text-green-700 font-black text-lg">
                    Ticket{exito.cantidad > 1 ? 's' : ''} registrado{exito.cantidad > 1 ? 's' : ''}
                  </div>
                  <div className="text-green-600 text-sm mt-1 font-bold">Numero: {exito.numero}</div>
                </div>
                {exito.alumno && (
                  <div className="bg-white rounded-lg p-3 mt-3 text-sm text-gray-700 border border-green-100">
                    <div className="font-medium text-gray-900 mb-1">Resumen del ticket</div>
                    <div>Alumno: <span className="font-medium">{exito.alumno.nombre}</span></div>
                    <div>Grado: {exito.alumno.curso?.grado}° {exito.alumno.curso?.seccion}</div>
                    {exito.alumno.fechaNacimiento && (
                      <div>
                        Edad: {Math.floor((new Date() - new Date(exito.alumno.fechaNacimiento)) / (365.25 * 24 * 60 * 60 * 1000))} años
                      </div>
                    )}
                    <div>Plataforma: {form.plataforma}</div>
                    <div>Problema: {form.tipoProblema}</div>
                  </div>
                )}
                {exito.cantidad > 1 && (
                  <div className="text-green-600 text-xs text-center mt-2">Se crearon {exito.cantidad} tickets</div>
                )}
                <div className="text-center mt-3">
                  <button onClick={() => setExito(null)} className="text-sm text-green-700 underline">
                    Registrar otro ticket
                  </button>
                </div>
              </div>
            )}

            {!exito && (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Plataforma afectada *</label>
                    <select
                      name="plataforma"
                      value={form.plataforma}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Seleccionar...</option>
                      {PLATAFORMAS.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de incidencia *</label>
                    <select
                      name="tipoIncidenciaId"
                      value={form.tipoIncidenciaId}
                      onChange={e => {
                        const id = e.target.value
                        const tipo = tipos.find(t => t.id === parseInt(id))
                        setForm(prev => ({
                          ...prev,
                          tipoIncidenciaId: id,
                          tipoProblema: tipo ? tipo.nombre : ''
                        }))
                      }}
                      required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Seleccionar tipo...</option>
                      {tipos.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.nombre}
                        </option>
                      ))}
                    </select>
                    {form.tipoIncidenciaId && tipos.find(t => t.id === parseInt(form.tipoIncidenciaId)) && (
                      <div className="mt-1 text-xs text-gray-400">
                        Categoria: {tipos.find(t => t.id === parseInt(form.tipoIncidenciaId)).categoria}
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-brand-bg-light border border-gray-150 rounded-[18px] p-4">
                  <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">A quien afecta</div>

                  {cargandoDatos ? (
                    <div className="text-sm text-gray-500">Cargando datos vinculados...</div>
                  ) : esPadre ? (
                    <div className="space-y-3">
                      {alumnos.length === 0 ? (
                        <p className="text-sm text-gray-400">No tienes hijos vinculados a esta cuenta.</p>
                      ) : alumnoSeleccionado.length === 1 ? (
                        <div className="bg-white border border-blue-100 rounded-xl px-4 py-3 text-sm">
                          <span className="font-medium text-blue-900">{alumnoSeleccionado[0].nombre}</span>
                          <span className="text-blue-600"> - {alumnoSeleccionado[0].curso?.grado}° {alumnoSeleccionado[0].curso?.seccion}</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs text-gray-500">Selecciona uno o mas hijos vinculados.</p>
                          <div className="border border-gray-300 rounded-lg p-2 max-h-52 overflow-y-auto space-y-1 bg-white">
                            {alumnos.map(a => (
                              <label
                                key={a.id}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition ${
                                  alumnoIds.includes(a.id) ? 'bg-blue-100 text-blue-900' : 'hover:bg-gray-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={alumnoIds.includes(a.id)}
                                  onChange={() => toggleAlumno(a.id)}
                                  className="accent-blue-900"
                                />
                                <span>{a.nombre} - {a.curso?.grado}° {a.curso?.seccion}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : esEstudiante ? (
                    <div className="space-y-2">
                      {alumnoSeleccionado.length > 0 ? (
                        <div className="bg-white border border-green-100 rounded-xl px-4 py-3 text-sm">
                          <span className="font-medium text-green-900">{alumnoSeleccionado[0].nombre}</span>
                          <span className="text-green-600"> - {alumnoSeleccionado[0].curso?.grado}° {alumnoSeleccionado[0].curso?.seccion}</span>
                        </div>
                      ) : (
                        <div className="bg-white border border-amber-100 rounded-xl px-4 py-3 text-sm text-amber-900">
                          El sistema no encontro un alumno vinculado automaticamente. Puedes continuar y soporte revisara tu ticket.
                        </div>
                      )}
                      <p className="text-xs text-gray-500">
                        No necesitas elegir tu nombre otra vez, porque la cuenta ya esta vinculada.
                      </p>
                    </div>
                  ) : esDocente ? (
                    <div className="space-y-2">
                      <div className="bg-white border border-indigo-100 rounded-xl px-4 py-3 text-sm">
                        <span className="font-medium text-indigo-900">{usuario?.nombre}</span>
                        <span className="text-indigo-600"> - {textoCurso(usuario)}</span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Tu sede y tu aula quedan tomadas por defecto. No hace falta elegir hijo.
                      </p>
                    </div>
                  ) : (
                    <div>
                      {alumnos.length === 0 ? (
                        <p className="text-sm text-gray-400">No hay alumnos disponibles</p>
                      ) : (
                        <select
                          value={alumnoIds[0] || ''}
                          onChange={e => setAlumnoIds(e.target.value ? [parseInt(e.target.value)] : [])}
                          required={!['admin', 'soporte'].includes(usuario?.rol)}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                          <option value="">Seleccionar alumno...</option>
                          {alumnos.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.nombre} - {a.curso?.grado}° {a.curso?.seccion}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descripcion del problema *</label>
                  <textarea
                    name="descripcion"
                    value={form.descripcion}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="Describe con detalle el problema que presenta..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-2">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full bg-blue-900 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-60"
                >
                  {enviando ? 'Enviando...' : `Registrar ticket${alumnoIds.length > 1 ? 's' : ''}`}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
