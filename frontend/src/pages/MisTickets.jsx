import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'
import TopNotifications from '../components/TopNotifications'

const COLORES = {
  Abierto: 'bg-red-100 text-red-700',
  'En Proceso': 'bg-yellow-100 text-yellow-700',
  'En Espera': 'bg-orange-100 text-orange-700',
  Resuelto: 'bg-green-100 text-green-700',
  Cerrado: 'bg-gray-100 text-gray-600',
}

export default function MisTickets() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const [tickets, setTickets] = useState([])
  const [seleccionado, setSeleccionado] = useState(null)
  const [reabriendo, setReabriendo] = useState(false)

  useEffect(() => {
    api.get('/tickets').then(res => setTickets(res.data)).catch(console.error)
  }, [])

  const reabrir = async (ticket) => {
    setReabriendo(true)
    try {
      await api.post('/tickets/' + ticket.id + '/reabrir')
      const res = await api.get('/tickets')
      setTickets(res.data)
      setSeleccionado(null)
    } catch (err) {
      alert(err.response?.data?.error || 'Error al reabrir ticket')
    } finally {
      setReabriendo(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Mis Tickets" />
      <TopNotifications />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">
        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-6 py-4 shadow flex flex-col gap-1">
          <span className="font-extrabold text-xs tracking-wider uppercase">Mis Tickets</span>
          <p className="text-[11px] text-white/80">Seguimiento de tus casos sin ventanas emergentes.</p>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-8">
          {usuario && (
            <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm p-5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-1">Sesión activa</div>
                <h1 className="text-xl font-black text-brand-navy">Bienvenido, {usuario.nombre}</h1>
                <p className="text-sm text-gray-500 mt-1">
                  {usuario.rol === 'padre' ? 'Padre de Familia' : usuario.rol}
                </p>
              </div>
              <button
                onClick={() => navigate('/nuevo-ticket')}
                className="bg-brand-orange hover:bg-brand-orange/90 text-white px-5 py-2.5 rounded-full text-xs font-black transition shadow-sm"
              >
                Crear ticket
              </button>
            </div>
          )}

          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
              <div className="text-4xl mb-3">📋</div>
              <div className="text-gray-500 mb-4">No tienes tickets registrados aún</div>
              <button
                onClick={() => navigate('/nuevo-ticket')}
                className="bg-blue-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-800 transition"
              >
                Registrar mi primer ticket
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map(ticket => (
                <div
                  key={ticket.id}
                  onClick={() => setSeleccionado(ticket)}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 cursor-pointer hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start flex-wrap gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-blue-900">{ticket.numero}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${COLORES[ticket.estado]}`}>
                          {ticket.estado}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700 mt-1">
                        {ticket.plataforma} — {ticket.tipoProblema}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Alumno: {ticket.alumno?.nombre} | {ticket.alumno?.curso?.grado}° {ticket.alumno?.curso?.seccion}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 text-right">
                      {new Date(ticket.creadoEn).toLocaleDateString('es-PE')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {seleccionado && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-blue-900">{seleccionado.numero}</h2>
                <button
                  onClick={() => setSeleccionado(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">Estado:</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${COLORES[seleccionado.estado]}`}>
                    {seleccionado.estado}
                  </span>
                </div>
                <div><span className="font-medium">Plataforma:</span> {seleccionado.plataforma}</div>
                <div><span className="font-medium">Problema:</span> {seleccionado.tipoProblema}</div>
                <div><span className="font-medium">Alumno:</span> {seleccionado.alumno?.nombre}</div>
                <div>
                  <span className="font-medium">Grado:</span> {seleccionado.alumno?.curso?.grado}° {seleccionado.alumno?.curso?.seccion}
                  {seleccionado.alumno?.fechaNacimiento && (
                    <span>
                      {' '}— {Math.floor((new Date() - new Date(seleccionado.alumno.fechaNacimiento)) / (365.25 * 24 * 60 * 60 * 1000))} años
                    </span>
                  )}
                </div>
                <div><span className="font-medium">Descripción:</span> {seleccionado.descripcion}</div>
                {seleccionado.solucion && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-2">
                    <span className="font-medium text-green-700">Solución aplicada:</span>
                    <p className="text-green-600 mt-1">{seleccionado.solucion}</p>
                  </div>
                )}
                {seleccionado.historial?.length > 0 && (
                  <div className="mt-3">
                    <div className="font-medium mb-2">Historial de seguimiento:</div>
                    <div className="space-y-1">
                      {seleccionado.historial.map(h => (
                        <div key={h.id} className="text-xs bg-gray-50 rounded p-2 border border-gray-100">
                          <span className="font-medium">{h.estadoAntes} → {h.estadoDespues}</span>
                          {h.comentario && <span className="text-gray-500 ml-2">— {h.comentario}</span>}
                          <span className="text-gray-400 ml-2">{new Date(h.creadoEn).toLocaleDateString('es-PE')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {(seleccionado.estado === 'Resuelto' || seleccionado.estado === 'Cerrado') && (
                <button
                  onClick={() => reabrir(seleccionado)}
                  disabled={reabriendo}
                  className="w-full mt-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold py-2 rounded-lg text-sm transition disabled:opacity-60"
                >
                  {reabriendo ? 'Reabriendo...' : 'Reabrir ticket — La solución no fue efectiva'}
                </button>
              )}
              <button
                onClick={() => setSeleccionado(null)}
                className="w-full mt-3 border border-gray-300 text-gray-600 py-2 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
