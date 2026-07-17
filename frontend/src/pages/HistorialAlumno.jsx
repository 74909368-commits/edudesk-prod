import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const COLORES = {
  'Abierto': 'bg-red-100 text-red-700',
  'En Proceso': 'bg-yellow-100 text-yellow-700',
  'En Espera': 'bg-orange-100 text-orange-700',
  'Resuelto': 'bg-green-100 text-green-700',
  'Cerrado': 'bg-gray-100 text-gray-600',
}

export default function HistorialAlumno() {
  const { usuario } = useAuth()
  const [busqueda, setBusqueda] = useState('')
  const [resultados, setResultados] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [alumnoSel, setAlumnoSel] = useState(null)
  const [tickets, setTickets] = useState([])
  const [cargandoHistorial, setCargandoHistorial] = useState(false)

  const handleBuscar = async () => {
    if (busqueda.length < 2) return
    setBuscando(true)
    try {
      const res = await api.get('/alumnos/buscar', { params: { q: busqueda } })
      setResultados(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setBuscando(false)
    }
  }

  const cargarHistorial = async (alumno) => {
    setAlumnoSel(alumno)
    setCargandoHistorial(true)
    try {
      const res = await api.get(`/alumnos/${alumno.id}/historial`)
      setTickets(res.data.tickets)
    } catch (err) {
      console.error(err)
    } finally {
      setCargandoHistorial(false)
    }
  }

  useEffect(() => {
    if (busqueda.length >= 2) {
      const timer = setTimeout(handleBuscar, 400)
      return () => clearTimeout(timer)
    } else {
      setResultados([])
    }
  }, [busqueda])

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Historial por Alumno" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-blue-900 text-white px-6 py-3 shadow">
          <span className="font-semibold text-sm">Historial por Alumno</span>
        </div>
        <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h1 className="text-xl font-bold text-blue-900 mb-2">Buscar alumno</h1>
          <p className="text-sm text-gray-500 mb-4">Ingresa el nombre del alumno para ver su historial de incidencias.</p>
          <div className="flex gap-3">
            <input
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Nombre del alumno..."
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button onClick={handleBuscar} disabled={buscando}
              className="bg-blue-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-800 transition disabled:opacity-60">
              {buscando ? 'Buscando...' : 'Buscar'}
            </button>
          </div>

          {resultados.length > 0 && !alumnoSel && (
            <div className="mt-4 space-y-2">
              {resultados.map(a => (
                <div key={a.id} onClick={() => cargarHistorial(a)}
                  className="flex justify-between items-center p-3 rounded-lg border border-gray-100 hover:bg-blue-50 cursor-pointer transition">
                  <div>
                    <span className="font-medium text-gray-900">{a.nombre}</span>
                    <span className="text-sm text-gray-500 ml-2">{a.curso.grado}° {a.curso.seccion}</span>
                  </div>
                  <div className="text-xs text-gray-400">{a._count.tickets} ticket(s)</div>
                </div>
              ))}
            </div>
          )}

          {resultados.length === 0 && busqueda.length >= 2 && !buscando && (
            <p className="mt-4 text-sm text-gray-400">No se encontraron alumnos con ese nombre.</p>
          )}
        </div>

        {alumnoSel && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-lg font-bold text-blue-900">{alumnoSel.nombre}</h2>
                <p className="text-sm text-gray-500">{alumnoSel.curso.grado}° {alumnoSel.curso.seccion}</p>
              </div>
              <button onClick={() => { setAlumnoSel(null); setTickets([]) }}
                className="text-sm text-blue-600 hover:text-blue-800 underline">
                Buscar otro alumno
              </button>
            </div>

            {cargandoHistorial ? (
              <p className="text-sm text-gray-400">Cargando historial...</p>
            ) : tickets.length === 0 ? (
              <div className="bg-gray-50 rounded-xl p-8 text-center">
                <p className="text-gray-400">No se encontraron incidencias previas para este alumno.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map(t => (
                  <div key={t.id} className="border border-gray-100 rounded-xl p-4 hover:shadow-sm transition">
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-blue-900">{t.numero}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${COLORES[t.estado]}`}>{t.estado}</span>
                          {t.prioridad === 'Alta' && (
                            <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-medium">ALTA</span>
                          )}
                        </div>
                        <div className="text-sm text-gray-700 mt-1">
                          {t.plataforma} — {t.tipoProblema}
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          Reportado por: {t.reportante?.nombre} ({t.reportante?.rol})
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        <div>{new Date(t.creadoEn).toLocaleDateString('es-PE')}</div>
                      </div>
                    </div>
                    {t.solucion && (
                      <div className="mt-2 bg-green-50 border border-green-100 rounded-lg p-2 text-xs text-green-700">
                        <span className="font-medium">Solucion:</span> {t.solucion}
                      </div>
                    )}
                    {t.historial?.length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-blue-600 cursor-pointer hover:text-blue-800">Ver historial de cambios</summary>
                        <div className="mt-1 space-y-1">
                          {t.historial.map(h => (
                            <div key={h.id} className="text-xs bg-gray-50 rounded p-2 border border-gray-100">
                              <span className="font-medium">{h.estadoAntes} → {h.estadoDespues}</span>
                              {h.comentario && <span className="text-gray-500 ml-2">— {h.comentario}</span>}
                              <span className="text-gray-400 ml-2">{new Date(h.creadoEn).toLocaleDateString('es-PE')}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
