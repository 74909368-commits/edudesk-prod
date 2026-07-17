import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import Sidebar from '../components/Sidebar'

export default function ChatGeneral() {
  const { usuario } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [tickets, setTickets] = useState([])
  
  // Selected targets
  const [selectedUser, setSelectedUser] = useState(null)
  const [selectedTicket, setSelectedTicket] = useState(null)
  
  // Chat tab: 'direct' or 'tickets'
  const [activeTab, setActiveTab] = useState('direct')
  
  const [mensajes, setMensajes] = useState([])
  const [inputMsg, setInputMsg] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  
  const chatEndRef = useRef(null)

  // Fetch contacts and tickets once
  useEffect(() => {
    // Load contacts
    api.get('/chats/usuarios')
      .then(res => setUsuarios(res.data))
      .catch(err => console.error(err))

    // Load active tickets
    api.get('/tickets')
      .then(res => setTickets(res.data))
      .catch(err => console.error(err))
  }, [])

  // Auto-scroll on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  // Load chat messages when context changes
  useEffect(() => {
    let intervalId = null
    
    const cargarMensajes = async () => {
      if (activeTab === 'direct' && selectedUser) {
        try {
          const res = await api.get(`/chats/privado/${selectedUser.id}`)
          setMensajes(res.data)
        } catch (e) {
          console.error(e)
        }
      } else if (activeTab === 'tickets' && selectedTicket) {
        try {
          const res = await api.get(`/chats/ticket/${selectedTicket.id}`)
          setMensajes(res.data)
        } catch (e) {
          console.error(e)
        }
      } else {
        setMensajes([])
      }
    }

    cargarMensajes()

    // Real-time polling every 3 seconds to sync conversation
    if ((activeTab === 'direct' && selectedUser) || (activeTab === 'tickets' && selectedTicket)) {
      intervalId = setInterval(cargarMensajes, 3000)
    }

    return () => {
      if (intervalId) clearInterval(intervalId)
    }
  }, [activeTab, selectedUser, selectedTicket])

  const enviarMensaje = async (e) => {
    e.preventDefault()
    if (!inputMsg.trim() || enviando) return

    setEnviando(true)
    const contenido = inputMsg
    setInputMsg('')

    // Optimistic UI update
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
        // Replace temp msg with db msg
        setMensajes(prev => prev.map(m => m.id === temporalMsg.id ? res.data : m))
      } else if (activeTab === 'tickets' && selectedTicket) {
        const res = await api.post(`/chats/ticket/${selectedTicket.id}`, { contenido })
        setMensajes(prev => prev.map(m => m.id === temporalMsg.id ? res.data : m))
      }
    } catch (err) {
      console.error('Error al enviar mensaje:', err)
      // Remove or mark as error
      setMensajes(prev => prev.filter(m => m.id !== temporalMsg.id))
      alert('Error de conexión al enviar el mensaje')
    } finally {
      setEnviando(false)
    }
  }

  // Filter contacts by search query
  const contactsFiltrados = usuarios.filter(u => 
    u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.rol.toLowerCase().includes(busqueda.toLowerCase())
  )

  // Filter tickets by search query
  const ticketsFiltrados = tickets.filter(t => 
    t.numero.toLowerCase().includes(busqueda.toLowerCase()) ||
    t.plataforma.toLowerCase().includes(busqueda.toLowerCase()) ||
    t.descripcion.toLowerCase().includes(busqueda.toLowerCase())
  )

  const formatHora = (isoStr) => {
    const d = new Date(isoStr)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const roleLabel = (rol) => {
    const roles = {
      admin: 'Supervisor',
      jefe_soporte: 'Jefe Soporte',
      soporte: 'Soporte',
      padre: 'Padre',
      docente: 'Docente',
      estudiante: 'Estudiante',
      directivo: 'Directivo'
    }
    return roles[rol] || rol
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar titulo="Comunicaciones" />
      
      <div className="flex-1 ml-0 lg:ml-64 h-screen flex flex-col font-sans">
        
        {/* Header */}
        <div className="bg-brand-navy text-white px-6 py-4 shadow-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">💬</span>
            <div>
              <h1 className="text-sm font-extrabold tracking-wide">CHAT EN TIEMPO REAL</h1>
              <p className="text-[10px] text-brand-lime font-semibold uppercase tracking-wider">Centro de Soporte EduDesk</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            <span>Conectado como {usuario?.nombre} ({roleLabel(usuario?.rol)})</span>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="flex-1 overflow-hidden flex flex-row">
          
          {/* Left Panel: Contacts / Tickets selector */}
          <div className="w-80 border-r border-gray-200 bg-white flex flex-col h-full">
            
            {/* Tabs */}
            <div className="flex border-b border-gray-150 p-2 gap-1 bg-gray-50">
              <button 
                onClick={() => { setActiveTab('direct'); setBusqueda(''); setSelectedTicket(null) }}
                className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'direct' ? 'bg-brand-navy text-white shadow-sm' : 'text-gray-600 hover:bg-gray-150'}`}
              >
                👤 Mensajes Directos
              </button>
              <button 
                onClick={() => { setActiveTab('tickets'); setBusqueda(''); setSelectedUser(null) }}
                className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'tickets' ? 'bg-brand-navy text-white shadow-sm' : 'text-gray-600 hover:bg-gray-150'}`}
              >
                🎫 Canales Tickets
              </button>
            </div>

            {/* Search Input */}
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder={activeTab === 'direct' ? "Buscar contactos..." : "Buscar por # ticket..."}
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  className="w-full bg-gray-100 text-xs border border-gray-200 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                />
                <span className="absolute left-2.5 top-2.5 text-gray-400 text-xs">🔍</span>
              </div>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
              {activeTab === 'direct' ? (
                contactsFiltrados.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400">No se encontraron contactos</div>
                ) : (
                  contactsFiltrados.map(contact => (
                    <button
                      key={contact.id}
                      onClick={() => setSelectedUser(contact)}
                      className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${selectedUser?.id === contact.id ? 'bg-brand-orange/10 border-l-4 border-brand-orange' : 'hover:bg-gray-50'}`}
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-brand-navy text-white flex items-center justify-center font-bold text-sm shadow-inner uppercase">
                          {contact.nombre.charAt(0)}
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white"></span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-gray-800 truncate">{contact.nombre}</span>
                          <span className="text-[9px] bg-gray-100 text-gray-500 rounded px-1.5 py-0.5 font-bold uppercase">
                            {roleLabel(contact.rol)}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-400 truncate block mt-0.5">{contact.correo}</span>
                      </div>
                    </button>
                  ))
                )
              ) : (
                ticketsFiltrados.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400">No hay tickets activos</div>
                ) : (
                  ticketsFiltrados.map(ticket => (
                    <button
                      key={ticket.id}
                      onClick={() => setSelectedTicket(ticket)}
                      className={`w-full text-left p-3.5 flex flex-col gap-1 transition-colors cursor-pointer border-b ${selectedTicket?.id === ticket.id ? 'bg-brand-orange/10 border-l-4 border-brand-orange' : 'hover:bg-gray-50'}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black text-brand-navy">{ticket.numero}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                          ticket.estado === 'Abierto' ? 'bg-green-100 text-green-700' :
                          ticket.estado === 'Asignado' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {ticket.estado}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-gray-700 truncate">{ticket.plataforma}</div>
                      <div className="text-[10px] text-gray-400 truncate">{ticket.descripcion}</div>
                    </button>
                  ))
                )
              )}
            </div>
          </div>

          {/* Right Panel: Chat Messages screen */}
          <div className="flex-1 flex flex-col h-full bg-[#efeae2] relative shadow-inner">
            
            {/* Inside Chat Header */}
            {((activeTab === 'direct' && selectedUser) || (activeTab === 'tickets' && selectedTicket)) ? (
              <>
                <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-orange text-white flex items-center justify-center font-bold text-sm shadow-md uppercase">
                      {activeTab === 'direct' ? selectedUser.nombre.charAt(0) : '#'}
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-gray-800">
                        {activeTab === 'direct' ? selectedUser.nombre : `Canal Ticket ${selectedTicket.numero}`}
                      </h3>
                      <p className="text-[10px] text-green-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block animate-pulse"></span>
                        {activeTab === 'direct' ? `Chat privado con ${roleLabel(selectedUser.rol)}` : `Conversación del ticket (${selectedTicket.plataforma})`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages Box */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {mensajes.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-gray-400">
                      Envía un mensaje para comenzar la conversación
                    </div>
                  ) : (
                    mensajes.map((msg) => {
                      const soyYo = msg.emisorId === usuario.id
                      return (
                        <div key={msg.id} className={`flex ${soyYo ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[70%] rounded-2xl px-4 py-2 text-xs shadow-sm relation ${
                            soyYo 
                              ? 'bg-[#d9fdd3] text-gray-800 rounded-tr-none' 
                              : 'bg-white text-gray-800 rounded-tl-none'
                          }`}>
                            {!soyYo && (
                              <div className="text-[9px] font-bold text-brand-orange block mb-1">
                                {msg.emisor.nombre} ({roleLabel(msg.emisor.rol)})
                              </div>
                            )}
                            <div className="whitespace-pre-wrap leading-relaxed">{msg.contenido}</div>
                            <div className="text-[9px] text-gray-400 text-right mt-1 font-semibold">
                              {formatHora(msg.creadoEn)}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Footer Send Input */}
                <form onSubmit={enviarMensaje} className="bg-white border-t border-gray-200 p-3.5 flex gap-3 items-center">
                  <input 
                    type="text" 
                    placeholder="Escribe un mensaje aquí..."
                    value={inputMsg}
                    onChange={e => setInputMsg(e.target.value)}
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-navy/35"
                  />
                  <button 
                    type="submit" 
                    disabled={enviando || !inputMsg.trim()}
                    className="bg-brand-navy hover:bg-brand-orange text-white w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    🚀
                  </button>
                </form>
              </>
            ) : (
              // Empty State
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-gray-50/50">
                <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-md text-3xl mb-4 border border-gray-100 animate-bounce">
                  💬
                </div>
                <h3 className="text-gray-800 font-bold text-sm mb-1">Tu canal de asistencia en tiempo real</h3>
                <p className="text-gray-500 text-xs max-w-sm">
                  {activeTab === 'direct' 
                    ? 'Selecciona un usuario de la lista de la izquierda para enviarle un mensaje directo privado y resolver dudas.'
                    : 'Selecciona uno de tus canales de Tickets activos para comunicarte directamente con el personal asignado al problema.'
                  }
                </p>
                <div className="mt-8 flex gap-3 text-[10px] text-gray-400 font-bold bg-white px-4 py-2 rounded-full border border-gray-100">
                  <span>🔒 Canales encriptados</span>
                  <span>•</span>
                  <span>⚡ Respuestas al instante</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
