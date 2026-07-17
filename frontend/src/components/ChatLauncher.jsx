import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { cachedRequest } from '../utils/cache'

export default function ChatLauncher() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const chatEndRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [usuarios, setUsuarios] = useState([])
  const [tickets, setTickets] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [activeTab, setActiveTab] = useState('direct')
  const [mensajes, setMensajes] = useState([])
  const [inputMsg, setInputMsg] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!open) return
    setCargando(true)
    Promise.all([
      cachedRequest(async () => {
        const res = await api.get('/chats/usuarios')
        return res.data
      }, `chat:users:${usuario?.rol || 'anon'}:${usuario?.sedeId || 'all'}:v1`, 2 * 60 * 1000),
      cachedRequest(async () => {
        const res = await api.get('/tickets')
        return res.data
      }, `chat:tickets:${usuario?.rol || 'anon'}:${usuario?.sedeId || 'all'}:v1`, 2 * 60 * 1000)
    ])
      .then(([usersData, ticketsData]) => {
        setUsuarios(usersData)
        setTickets(ticketsData)
      })
      .catch(console.error)
      .finally(() => setCargando(false))
  }, [open])

  useEffect(() => {
    if (!open) return
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes, open])

  useEffect(() => {
    if (!open) return
    let intervalId = null

    const cargarMensajes = async () => {
      if (activeTab === 'direct' && selectedUser) {
        const res = await api.get(`/chats/privado/${selectedUser.id}`)
        setMensajes(res.data)
      } else if (activeTab === 'tickets' && selectedTicket) {
        const res = await api.get(`/chats/ticket/${selectedTicket.id}`)
        setMensajes(res.data)
      } else {
        setMensajes([])
      }
    }

    cargarMensajes().catch(console.error)

    if ((activeTab === 'direct' && selectedUser) || (activeTab === 'tickets' && selectedTicket)) {
      intervalId = setInterval(() => {
        cargarMensajes().catch(console.error)
      }, 3000)
    }

    return () => {
      if (intervalId) clearInterval(intervalId)
    }
  }, [open, activeTab, selectedUser, selectedTicket])

  const roleLabel = (rol) => ({
    admin: 'Supervisor',
    jefe_soporte: 'Jefe Soporte',
    soporte: 'Soporte',
    padre: 'Padre',
    docente: 'Docente',
    estudiante: 'Estudiante',
    directivo: 'Directivo'
  }[rol] || rol)

  const contactsFiltrados = useMemo(() => {
    return usuarios.filter(u =>
      u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      u.rol.toLowerCase().includes(busqueda.toLowerCase()) ||
      (u.region || '').toLowerCase().includes(busqueda.toLowerCase())
    )
  }, [usuarios, busqueda])

  const ticketsFiltrados = useMemo(() => {
    return tickets.filter(t =>
      t.numero.toLowerCase().includes(busqueda.toLowerCase()) ||
      t.plataforma.toLowerCase().includes(busqueda.toLowerCase()) ||
      t.descripcion.toLowerCase().includes(busqueda.toLowerCase())
    )
  }, [tickets, busqueda])

  const enviarMensaje = async (e) => {
    e.preventDefault()
    if (!inputMsg.trim() || enviando) return

    setEnviando(true)
    const contenido = inputMsg
    setInputMsg('')

    const temporalMsg = {
      id: Date.now(),
      contenido,
      creadoEn: new Date().toISOString(),
      emisorId: usuario.id,
      emisor: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }
    }
    setMensajes(prev => [...prev, temporalMsg])

    try {
      if (activeTab === 'direct' && selectedUser) {
        const res = await api.post(`/chats/privado/${selectedUser.id}`, { contenido })
        setMensajes(prev => prev.map(m => m.id === temporalMsg.id ? res.data : m))
      } else if (activeTab === 'tickets' && selectedTicket) {
        const res = await api.post(`/chats/ticket/${selectedTicket.id}`, { contenido })
        setMensajes(prev => prev.map(m => m.id === temporalMsg.id ? res.data : m))
      }
    } catch (err) {
      setMensajes(prev => prev.filter(m => m.id !== temporalMsg.id))
      alert('Error de conexion al enviar el mensaje')
    } finally {
      setEnviando(false)
    }
  }

  const selectedTitle = activeTab === 'direct'
    ? selectedUser?.nombre
    : selectedTicket?.numero

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-[60] w-14 h-14 rounded-full bg-brand-navy text-white shadow-2xl flex items-center justify-center hover:bg-brand-primary transition"
        title="Abrir chat"
      >
        💬
      </button>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute bottom-4 right-4 h-[min(680px,calc(100vh-2rem))] w-[min(430px,calc(100vw-2rem))] rounded-[24px] overflow-hidden bg-white shadow-2xl flex flex-col">
            <div className="bg-brand-navy text-white px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-lime">Chat</div>
                <div className="text-sm font-bold">Mensajeria por sede</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate('/chat')}
                  className="text-[11px] font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition"
                >
                  Abrir completo
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex border-b border-gray-200">
              <button
                onClick={() => { setActiveTab('direct'); setSelectedTicket(null); setBusqueda('') }}
                className={`flex-1 py-3 text-xs font-black uppercase tracking-wider ${activeTab === 'direct' ? 'text-brand-navy border-b-2 border-brand-orange' : 'text-gray-500'}`}
              >
                Contactos
              </button>
              <button
                onClick={() => { setActiveTab('tickets'); setSelectedUser(null); setBusqueda('') }}
                className={`flex-1 py-3 text-xs font-black uppercase tracking-wider ${activeTab === 'tickets' ? 'text-brand-navy border-b-2 border-brand-orange' : 'text-gray-500'}`}
              >
                Tickets
              </button>
            </div>

            <div className="p-3 border-b border-gray-100">
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder={activeTab === 'direct' ? 'Buscar contactos por nombre o sede...' : 'Buscar por ticket o plataforma...'}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              {!selectedTitle ? (
                <div className="flex-1 overflow-y-auto">
                  {cargando ? (
                    <div className="p-6 text-sm text-gray-500">Cargando chats...</div>
                  ) : activeTab === 'direct' ? (
                    contactsFiltrados.length === 0 ? (
                      <div className="p-6 text-sm text-gray-400">No se encontraron contactos segun tu sede.</div>
                    ) : (
                      contactsFiltrados.map(contact => (
                        <button
                          key={contact.id}
                          onClick={() => setSelectedUser(contact)}
                          className="w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3"
                        >
                          <div className="w-10 h-10 rounded-full bg-brand-navy text-white flex items-center justify-center font-black text-sm">
                            {contact.nombre.charAt(0)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-sm font-bold text-gray-800 truncate">{contact.nombre}</div>
                              <div className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                                {roleLabel(contact.rol)}
                              </div>
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">
                              {contact.region || 'Sin region'} {contact.sedeId ? `· sede ${contact.sedeId}` : ''}
                            </div>
                          </div>
                        </button>
                      ))
                    )
                  ) : (
                    ticketsFiltrados.length === 0 ? (
                      <div className="p-6 text-sm text-gray-400">No hay tickets para conversar.</div>
                    ) : (
                      ticketsFiltrados.map(ticket => (
                        <button
                          key={ticket.id}
                          onClick={() => setSelectedTicket(ticket)}
                          className="w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-black text-brand-navy">{ticket.numero}</div>
                            <div className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-gray-100 text-gray-600">
                              {ticket.estado}
                            </div>
                          </div>
                          <div className="text-xs font-semibold text-gray-700 mt-1">{ticket.plataforma}</div>
                          <div className="text-[11px] text-gray-500 truncate mt-0.5">{ticket.descripcion}</div>
                        </button>
                      ))
                    )
                  )}
                </div>
              ) : (
                <>
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-brand-navy">
                        {activeTab === 'direct' ? selectedUser.nombre : `Ticket ${selectedTicket.numero}`}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {activeTab === 'direct'
                          ? `${roleLabel(selectedUser.rol)} · ${selectedUser.region || 'Sin region'}`
                          : `${selectedTicket.plataforma} · ${selectedTicket.estado}`
                        }
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedUser(null)
                        setSelectedTicket(null)
                        setMensajes([])
                      }}
                      className="text-xs font-bold text-gray-500 hover:text-brand-navy"
                    >
                      Volver
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto bg-[#f4efe7] p-4 space-y-3">
                    {mensajes.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-gray-500 text-center px-8">
                        Escribe el primer mensaje para iniciar esta conversacion.
                      </div>
                    ) : (
                      mensajes.map(msg => {
                        const soyYo = msg.emisorId === usuario.id
                        return (
                          <div key={msg.id} className={`flex ${soyYo ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs shadow-sm ${soyYo ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none'}`}>
                              {!soyYo && (
                                <div className="text-[10px] font-bold text-brand-orange mb-1">
                                  {msg.emisor?.nombre || 'Usuario'}
                                </div>
                              )}
                              <div className="whitespace-pre-wrap leading-relaxed">{msg.contenido}</div>
                              <div className="text-[9px] text-gray-400 text-right mt-1">
                                {new Date(msg.creadoEn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={enviarMensaje} className="bg-white border-t border-gray-200 p-3 flex gap-2">
                    <input
                      value={inputMsg}
                      onChange={e => setInputMsg(e.target.value)}
                      placeholder="Escribe un mensaje..."
                      className="flex-1 border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={enviando || !inputMsg.trim()}
                      className="w-11 h-11 rounded-full bg-brand-navy hover:bg-brand-primary text-white font-black disabled:opacity-60"
                    >
                      ➤
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
