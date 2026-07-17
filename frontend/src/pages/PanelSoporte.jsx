import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

const ESTADOS = ['Abierto', 'En Proceso', 'En Espera', 'Resuelto', 'Cerrado']
const COLORES = {
  'Abierto':    'bg-red-50 text-red-700 border-red-200',
  'En Proceso': 'bg-yellow-50 text-yellow-700 border-yellow-200',
  'En Espera':  'bg-orange-50 text-orange-700 border-orange-200',
  'Resuelto':   'bg-green-50 text-green-700 border-green-200',
  'Cerrado':    'bg-gray-50 text-gray-500 border-gray-200',
}

const COLORES_BADGE = {
  'Abierto':    'bg-red-100 text-red-700',
  'En Proceso': 'bg-yellow-100 text-yellow-700',
  'En Espera':  'bg-orange-100 text-orange-700',
  'Resuelto':   'bg-green-100 text-green-700',
  'Cerrado':    'bg-gray-100 text-gray-600',
}

export default function PanelSoporte() {
  const { usuario, logout } = useAuth()
  const [tickets, setTickets] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroPlataforma, setFiltroPlataforma] = useState('')
  const [busquedaTexto, setBusquedaTexto] = useState('')
  const [ticketSeleccionado, setTicketSeleccionado] = useState(null)
  const [historialActual, setHistorialActual] = useState([])
  const [cargandoHistorial, setCargandoHistorial] = useState(false)
  const [nuevoEstado, setNuevoEstado] = useState('')
  const [comentario, setComentario] = useState('')
  const [referencia, setReferencia] = useState('')
  const [solucion, setSolucion] = useState('')
  const [cargando, setCargando] = useState(false)

  const cargarTickets = async () => {
    try {
      const params = {}
      if (filtroEstado) params.estado = filtroEstado
      if (filtroPlataforma) params.plataforma = filtroPlataforma
      const res = await api.get('/tickets', { params })
      setTickets(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { cargarTickets() }, [filtroEstado, filtroPlataforma])

  const abrirTicket = async (ticket) => {
    setTicketSeleccionado(ticket)
    setNuevoEstado(ticket.estado)
    setHistorialActual([])
    setCargandoHistorial(true)
    try {
      const res = await api.get('/tickets/' + ticket.id + '/historial')
      setHistorialActual(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setCargandoHistorial(false)
    }
  }

  const actualizarTicket = async () => {
    if (!ticketSeleccionado) return
    setCargando(true)
    try {
      await api.patch(`/tickets/${ticketSeleccionado.id}`, {
        estado: nuevoEstado || ticketSeleccionado.estado,
        comentario,
        referencia,
        solucion
      })
      setTicketSeleccionado(null); setHistorialActual([])
      setComentario(''); setReferencia(''); setSolucion(''); setNuevoEstado('')
      cargarTickets()
    } catch (err) {
      console.error(err)
    } finally {
      setCargando(false)
    }
  }

  // Tickets con alerta (más de 48 horas sin actualizar)
  const ticketsFiltrados = tickets.filter(t => {
    if (!busquedaTexto) return true
    const q = busquedaTexto.toLowerCase()
    return t.numero.toLowerCase().includes(q) ||
      (t.alumno?.nombre || '').toLowerCase().includes(q) ||
      t.plataforma.toLowerCase().includes(q) ||
      (t.reportante?.nombre || '').toLowerCase().includes(q)
  })

  const conAlerta = (ticket) => {
    const horas = (new Date() - new Date(ticket.actualizadoEn)) / 36e5
    return horas > 48 && ticket.estado !== 'Cerrado' && ticket.estado !== 'Resuelto'
  }

  return (
    <div className="min-h-screen bg-brand-bg-light flex font-sans">
      <Sidebar titulo="Panel de Soporte" />
      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto">

        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-6 py-4 shadow flex items-center justify-between border-b border-white/10 flex-shrink-0">
          <h1 className="text-xs font-extrabold tracking-wider uppercase">Panel de Soporte Operacional</h1>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-6">

        {/* Métricas rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {ESTADOS.map(e => {
            const count = tickets.filter(t => t.estado === e).length
            const colores = COLORES[e].split(' ')
            return (
              <div key={e} className={'rounded-[20px] border p-4.5 text-center shadow-xs transition-colors ' + COLORES[e]}>
                <div className={'text-3xl font-extrabold ' + (colores[1] || 'text-brand-navy')}>
                  {count}
                </div>
                <div className={'text-[10px] uppercase font-bold tracking-wider mt-1.5 ' + (colores[1] || 'text-gray-400')}>{e}</div>
              </div>
            )
          })}
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-[24px] shadow-sm p-5 mb-6 border border-gray-150">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px] border border-gray-250 rounded-[12px] px-3.5 py-2 focus-within:ring-2 focus-within:ring-brand-primary focus-within:border-brand-primary placeholder:text-gray-400">
              <input value={busquedaTexto} onChange={e => setBusquedaTexto(e.target.value)}
                placeholder="Buscar por ticket, alumno o plataforma..."
                className="flex-1 text-xs bg-transparent border-0 outline-none focus:ring-0 p-0 text-brand-navy font-medium placeholder-gray-400" />
            </div>
            <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}
              className="border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary bg-white text-brand-navy font-semibold">
              <option value="">Todos los estados</option>
              {ESTADOS.map(e => <option key={e}>{e}</option>)}
            </select>
            <select value={filtroPlataforma} onChange={e => setFiltroPlataforma(e.target.value)}
              className="border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary bg-white text-brand-navy font-semibold">
              <option value="">Todas las plataformas</option>
              {['Pearson','Voxy','Khan Academy','ALEKS','Beeverso','Elesapiens','Google Workspace','Google Classroom','Innova Family'].map(p => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-auto">{tickets.length} ticket(s)</span>
          </div>
        </div>        {/* Lista de tickets */}
        <div className="space-y-3">
          {ticketsFiltrados.length === 0 && (
            <div className="bg-white rounded-[24px] p-12 text-center border border-gray-150">
              <div className="text-4xl mb-3 opacity-30 text-brand-navy">📂</div>
              <p className="text-brand-navy font-bold text-sm">
                {busquedaTexto ? 'No se encontraron tickets con ese criterio' : 'No hay tickets registrados aún'}
              </p>
              {!busquedaTexto && <p className="text-xs text-gray-400 mt-1">Los tickets aparecerán aquí cuando los usuarios los registren.</p>}
            </div>
          )}
          {ticketsFiltrados.map(ticket => (
            <div
              key={ticket.id}
              onClick={() => abrirTicket(ticket)}
              className={'bg-white rounded-[20px] border cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all ' +
                (conAlerta(ticket) ? 'border-red-300 shadow-sm shadow-red-50 bg-red-50/20 ' : 'border-gray-150 ') +
                (ticket.prioridad === 'Alta' ? 'border-l-4 border-l-brand-orange' : 'border-l-4 border-l-brand-navy')}
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="font-extrabold text-sm text-brand-navy">{ticket.numero}</span>
                      <span className={'text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ' + (COLORES_BADGE[ticket.estado] || 'bg-gray-100 text-gray-600')}>
                        {ticket.estado}
                      </span>
                      {ticket.prioridad === 'Alta' && (
                        <span className="text-[10px] bg-brand-orange text-white px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                          Alta Prioridad
                        </span>
                      )}
                      {conAlerta(ticket) && (
                        <span className="text-[10px] bg-red-50 text-red-650 border border-red-200 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                          +48h sin atender
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-brand-navy font-medium">
                      <span className="font-extrabold text-brand-primary">{ticket.plataforma}</span>
                      <span className="text-gray-300 mx-2">|</span>
                      <span className="text-gray-600">{ticket.tipoProblema}</span>
                    </div>
                    <div className="text-[11px] text-gray-400 mt-2">
                      Alumno: <span className="font-bold text-gray-600">{ticket.alumno?.nombre}</span>
                      <span className="text-gray-300 mx-2">|</span>
                      Grad/Secc: <span className="font-bold text-gray-600">{ticket.alumno?.curso?.grado}° {ticket.alumno?.curso?.seccion}</span>
                      <span className="text-gray-300 mx-2">|</span>
                      Reportó: <span className="font-bold text-gray-600">{ticket.reportante?.nombre}</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-gray-400 flex-shrink-0">
                    <div className="font-bold text-gray-600">{new Date(ticket.creadoEn).toLocaleDateString('es-PE')}</div>
                    <div className="mt-0.5">{new Date(ticket.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</div>
                    <div className="mt-1 text-[10px] bg-gray-50 border border-gray-100 px-2 py-0.5 rounded font-medium text-gray-600">{ticket.alumno?.colegio || 'Sede Central'}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal para actualizar ticket */}
      {ticketSeleccionado && (
        <div className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto border border-gray-150 animate-fade-in-up">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
              <h2 className="text-base font-extrabold text-brand-navy tracking-wide">
                Detalle del Ticket: {ticketSeleccionado.numero}
              </h2>
              <button onClick={() => setTicketSeleccionado(null)} className="text-gray-400 hover:text-brand-orange text-lg transition-colors font-bold p-1">✕</button>
            </div>

            <div className="bg-brand-bg-light rounded-[16px] p-4.5 text-xs mb-5 space-y-2 border border-brand-primary/10 text-brand-navy font-semibold">
              <div className="flex justify-between"><span className="text-gray-400 font-medium">Plataforma:</span> <span>{ticketSeleccionado.plataforma}</span></div>
              <div className="flex justify-between"><span className="text-gray-400 font-medium">Problema:</span> <span>{ticketSeleccionado.tipoProblema}</span></div>
              <div className="flex justify-between"><span className="text-gray-400 font-medium">Alumno:</span> <span>{ticketSeleccionado.alumno?.nombre}</span></div>
              <div className="flex justify-between"><span className="text-gray-400 font-medium">Grado:</span> <span>{ticketSeleccionado.alumno?.curso?.grado}° {ticketSeleccionado.alumno?.curso?.seccion}</span></div>
              <div className="flex justify-between"><span className="text-gray-400 font-medium">Reportado por:</span> <span>{ticketSeleccionado.reportante?.nombre}</span></div>
              <div className="pt-2 border-t border-gray-200/50 mt-1"><span className="text-gray-400 font-medium block mb-1">Descripción:</span> <span className="text-gray-700 font-medium bg-white p-2.5 rounded-lg border border-gray-200/80 block">{ticketSeleccionado.descripcion}</span></div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-brand-navy uppercase tracking-wider mb-1.5">Cambiar estado</label>
                <select
                  value={nuevoEstado}
                  onChange={e => setNuevoEstado(e.target.value)}
                  className="w-full border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary bg-white text-brand-navy font-semibold"
                >
                  {ESTADOS.map(e => <option key={e}>{e}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-brand-navy uppercase tracking-wider mb-1.5">Comentario / Bitácora</label>
                <textarea
                  value={comentario}
                  onChange={e => setComentario(e.target.value)}
                  rows={2}
                  placeholder="Describe la acción tomada en este seguimiento..."
                  className="w-full border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary text-brand-navy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-brand-navy uppercase tracking-wider mb-1.5">Referencia externa (opcional)</label>
                <input
                  value={referencia}
                  onChange={e => setReferencia(e.target.value)}
                  placeholder="Ej: REF-PEARSON-2026-001"
                  className="w-full border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary text-brand-navy font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-brand-navy uppercase tracking-wider mb-1.5">Solución aplicada (al resolver)</label>
                <textarea
                  value={solucion}
                  onChange={e => setSolucion(e.target.value)}
                  rows={2}
                  placeholder="Describe detalladamente cómo se resolvió la incidencia..."
                  className="w-full border border-gray-250 rounded-[12px] px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary text-brand-navy"
                />
              </div>

              {/* Historial */}
              {cargandoHistorial && <p className="text-[10px] text-gray-400 font-semibold animate-pulse">Cargando historial de cambios...</p>}
              {!cargandoHistorial && historialActual.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-brand-navy uppercase tracking-wider mb-1.5 font-extrabold">Historial del Ticket</label>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      {historialActual.map(h => (
                      <div key={h.id} className="text-[11px] bg-gray-50 rounded-[8px] p-2 border border-gray-150 text-brand-navy">
                        <span className="font-bold">{h.estadoAntes} → {h.estadoDespues}</span>
                        {h.comentario && <p className="text-gray-500 font-medium mt-0.5">{h.comentario}</p>}
                        <span className="text-gray-400 text-[9px] block mt-0.5">{new Date(h.creadoEn).toLocaleString('es-PE')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setTicketSeleccionado(null)}
                className="flex-1 border border-gray-250 text-gray-600 py-2.5 rounded-full text-xs font-bold hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={actualizarTicket}
                disabled={cargando}
                className="flex-1 bg-brand-orange text-white py-2.5 rounded-full text-xs font-bold hover:bg-brand-orange/95 transition disabled:opacity-60 shadow-md shadow-brand-orange/20"
              >
                {cargando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}