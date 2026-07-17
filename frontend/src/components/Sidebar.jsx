import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import ChatLauncher from './ChatLauncher'

const ROLE_MENU = {
  admin: {
    operation: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/soporte', label: 'Panel Soporte', icon: '🖥️' },
      { path: '/workspace', label: 'Workspace', icon: '🎛️' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
      { path: '/historial-alumno', label: 'Historial', icon: '📋' },
    ],
    config: [
      { path: '/admin/sedes', label: 'Sedes', icon: '🏛️' },
      { path: '/admin/usuarios', label: 'Usuarios', icon: '👥' },
      { path: '/admin/tipos', label: 'Tipos', icon: '🏷️' },
      { path: '/admin/permisos', label: 'Permisos', icon: '🔐' },
    ],
    advanced: [
      { path: '/admin/auditoria', label: 'Auditoría', icon: '📝' },
    ],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  jefe_soporte: {
    operation: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/soporte', label: 'Panel Soporte', icon: '🖥️' },
      { path: '/workspace', label: 'Workspace', icon: '🎛️' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
      { path: '/historial-alumno', label: 'Historial', icon: '📋' },
    ],
    config: [],
    advanced: [],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  soporte: {
    operation: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/soporte', label: 'Panel Soporte', icon: '🖥️' },
      { path: '/workspace', label: 'Workspace', icon: '🎛️' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
      { path: '/historial-alumno', label: 'Historial', icon: '📋' },
    ],
    config: [
      { path: '/admin/sedes', label: 'Sedes', icon: '🏛️' },
      { path: '/admin/usuarios', label: 'Usuarios', icon: '👥' },
      { path: '/admin/tipos', label: 'Tipos', icon: '🏷️' },
      { path: '/admin/permisos', label: 'Permisos', icon: '🔐' },
    ],
    advanced: [
      { path: '/admin/auditoria', label: 'Auditoría', icon: '📝' },
    ],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  directivo: {
    operation: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/workspace', label: 'Workspace', icon: '🎛️' },
      { path: '/mis-tickets', label: 'Mis Tickets', icon: '🎫' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
    ],
    config: [],
    advanced: [],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  padre: {
    operation: [
      { path: '/mis-tickets', label: 'Mis Tickets', icon: '🎫' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
    ],
    config: [],
    advanced: [],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  docente: {
    operation: [
      { path: '/mis-tickets', label: 'Mis Tickets', icon: '🎫' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
    ],
    config: [],
    advanced: [],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
  estudiante: {
    operation: [
      { path: '/mis-tickets', label: 'Mis Tickets', icon: '🎫' },
      { path: '/nuevo-ticket', label: 'Nuevo Ticket', icon: '➕' },
    ],
    config: [],
    advanced: [],
    help: [{ path: '/base-conocimiento', label: 'Ayuda', icon: '📖' }],
  },
}

const ROLE_LABEL = {
  admin: 'Supervisor de Sistema',
  jefe_soporte: 'Jefe de Soporte',
  soporte: 'Soporte Técnico',
  padre: 'Padre de Familia',
  docente: 'Docente',
  estudiante: 'Estudiante',
  directivo: 'Directivo',
}

function NavItem({ item, active, onClick, compact = false }) {
  return (
    <button
      onClick={onClick}
      className={
        'w-full flex items-center gap-3 rounded-[14px] transition-all text-left cursor-pointer ' +
        (compact ? 'px-3 py-2' : 'px-3 py-2.5') +
        ' ' +
        (active
          ? 'bg-white/12 text-white shadow-sm ring-1 ring-white/10'
          : 'text-slate-200 hover:text-white hover:bg-white/7')
      }
    >
      <span className={'shrink-0 ' + (compact ? 'text-sm' : 'text-base')}>
        {item.icon}
      </span>
      <span className={'font-semibold ' + (compact ? 'text-[11px]' : 'text-[12px]')}>
        {item.label}
      </span>
    </button>
  )
}

function MenuGroup({ title, items, location, navigate, setColapsado, compact = false }) {
  if (!items || items.length === 0) return null

  return (
    <div className="space-y-1.5">
      {title ? (
        <div className="px-2 pt-1 text-[9px] font-black uppercase tracking-[0.22em] text-brand-lime/90">
          {title}
        </div>
      ) : null}
      <div className="space-y-1">
        {items.map(item => (
          <NavItem
            key={item.path}
            item={item}
            active={location.pathname === item.path}
            compact={compact}
            onClick={() => {
              navigate(item.path)
              setColapsado(true)
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default function Sidebar({ titulo }) {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [colapsado, setColapsado] = useState(true)
  const [pendientesCount, setPendientesCount] = useState(0)
  const [solicitudes, setSolicitudes] = useState([])
  const [mostrandoNotis, setMostrandoNotis] = useState(false)
  const [resolviendo, setResolviendo] = useState(null)
  const [resultadoReset, setResultadoReset] = useState(null)
  const [dbSedes, setDbSedes] = useState([])
  const [mostrarAvanzados, setMostrarAvanzados] = useState(false)

  const menu = ROLE_MENU[usuario?.rol] || ROLE_MENU.padre
  const itemsVisibles = useMemo(() => {
    if (usuario?.rol === 'admin' || usuario?.rol === 'soporte') {
      return {
        operation: menu.operation,
        config: menu.config,
        advanced: mostrarAvanzados ? menu.advanced : [],
        help: menu.help,
      }
    }

    if (usuario?.rol === 'jefe_soporte') {
      return {
        operation: menu.operation,
        config: [],
        advanced: [],
        help: menu.help,
      }
    }

    return {
      operation: menu.operation,
      config: [],
      advanced: [],
      help: menu.help,
    }
  }, [menu, mostrarAvanzados, usuario?.rol])

  useEffect(() => {
    if (!usuario) return
    if (!['admin', 'jefe_soporte', 'soporte', 'directivo'].includes(usuario.rol)) return
    api.get('/sedes')
      .then(res => setDbSedes(res.data))
      .catch(err => console.error('Error fetching sedes in Sidebar:', err))
  }, [usuario])

  useEffect(() => {
    if (!usuario || !['admin', 'soporte', 'jefe_soporte'].includes(usuario.rol)) return
    const check = () => api.get('/reset/contar').then(r => setPendientesCount(r.data.total)).catch(() => {})
    check()
    const interval = setInterval(check, 10000)
    return () => clearInterval(interval)
  }, [usuario])

  const abrirNotificaciones = async () => {
    if (!usuario || !['admin', 'soporte', 'jefe_soporte'].includes(usuario.rol)) return
    try {
      const res = await api.get('/reset/pendientes')
      setSolicitudes(res.data)
      setMostrandoNotis(true)
    } catch (err) {}
  }

  const resolver = async (id) => {
    setResolviendo(id)
    try {
      const res = await api.post('/reset/' + id + '/resolver')
      setResultadoReset(res.data)
      setSolicitudes(prev => prev.filter(s => s.id !== id))
      setPendientesCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error(err)
    } finally {
      setResolviendo(null)
    }
  }

  const sedeActual = dbSedes.find(s => s.id === usuario?.sedeId)

  return (
    <>
      <button
        onClick={() => setColapsado(!colapsado)}
        className="lg:hidden fixed top-4 left-4 z-50 bg-brand-navy hover:bg-brand-primary text-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
      >
        {colapsado ? '☰' : '✕'}
      </button>

      <aside
        className={
          'fixed inset-y-0 left-0 z-40 w-[17rem] bg-gradient-to-b from-brand-navy to-brand-primary text-white transform transition-transform duration-200 flex flex-col font-sans shadow-xl ' +
          (colapsado ? '-translate-x-full' : 'translate-x-0') +
          ' lg:translate-x-0'
        }
      >
        <div className="p-4 border-b border-white/10 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <img
              src="https://www.innovaschools.edu.pe/sites/default/files/logo-innova-horizontal%201.svg"
              className="h-7 w-auto"
              style={{ filter: 'brightness(0) invert(1)' }}
              alt="Innova Schools Logo"
            />
          </div>
          <div className="text-[10px] text-brand-lime font-bold uppercase tracking-[0.22em]">
            {titulo || 'Gestión de incidencias'}
          </div>
        </div>

        <nav className="flex-1 p-2.5 space-y-3 overflow-y-auto">
          <MenuGroup
            title="Operación"
            items={itemsVisibles.operation}
            location={location}
            navigate={navigate}
            setColapsado={setColapsado}
            compact
          />

          {itemsVisibles.config.length > 0 && (
            <div className="rounded-[18px] border border-white/10 bg-white/5 p-2.5 space-y-2">
              <div className="px-1 text-[9px] font-black uppercase tracking-[0.24em] text-brand-lime/90">
                Configuración
              </div>
              <MenuGroup
                title=""
                items={itemsVisibles.config}
                location={location}
                navigate={navigate}
                setColapsado={setColapsado}
                compact
              />
              {itemsVisibles.advanced.length > 0 && (
                <div className="pt-1">
                  <button
                    onClick={() => setMostrarAvanzados(prev => !prev)}
                    className="w-full flex items-center justify-between rounded-[14px] bg-white/8 hover:bg-white/12 px-3 py-2 text-[11px] font-bold text-white transition"
                  >
                    <span>Más opciones</span>
                    <span>{mostrarAvanzados ? '−' : '+'}</span>
                  </button>
                  {mostrarAvanzados && (
                    <div className="mt-2">
                      <MenuGroup
                        title=""
                        items={itemsVisibles.advanced}
                        location={location}
                        navigate={navigate}
                        setColapsado={setColapsado}
                        compact
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <MenuGroup
            title="Ayuda"
            items={itemsVisibles.help}
            location={location}
            navigate={navigate}
            setColapsado={setColapsado}
            compact
          />
        </nav>

        <div className="p-3 border-t border-white/10 bg-black/10 space-y-3">
          <div className="bg-white/6 p-3 rounded-[18px] border border-white/10">
            <div className="flex items-start gap-3">
              {(usuario?.rol === 'admin' || usuario?.rol === 'soporte' || usuario?.rol === 'jefe_soporte') && (
                <button
                  onClick={abrirNotificaciones}
                  className="relative bg-white/10 hover:bg-white/20 text-white w-10 h-10 rounded-full flex items-center justify-center transition flex-shrink-0 cursor-pointer"
                >
                  <span className="text-base">🔔</span>
                  {pendientesCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-brand-orange text-white text-[9px] w-5 h-5 rounded-full flex items-center justify-center font-bold border-2 border-brand-navy shadow-sm">
                      {pendientesCount}
                    </span>
                  )}
                </button>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold truncate text-white">{usuario?.nombre}</div>
                <div className="text-[10px] text-gray-300 uppercase tracking-[0.18em] font-semibold mt-0.5">
                  {ROLE_LABEL[usuario?.rol] || usuario?.rol}
                </div>
              </div>
            </div>

            {['admin', 'jefe_soporte', 'soporte', 'directivo'].includes(usuario?.rol) && (
              <div className="space-y-2 mt-3 pt-3 border-t border-white/5">
                <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.18em] text-brand-lime font-bold">
                  <span>Workspace</span>
                  <span className="text-gray-300 normal-case font-semibold truncate max-w-[110px]" title={sedeActual?.nombre}>
                    {usuario?.region || 'Region 1'} · {sedeActual?.nombre || 'Sin sede'}
                  </span>
                </div>
                <button
                  onClick={() => navigate('/workspace')}
                  className="w-full bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-[14px] text-[11px] font-bold transition"
                >
                  Abrir configuración
                </button>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-[11px] font-bold text-gray-300 hover:bg-white/10 hover:text-red-300 transition-all cursor-pointer"
          >
            <span>🚪</span>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {mostrandoNotis && (
        <div className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-md p-6 max-h-[80vh] overflow-y-auto border border-gray-100 font-sans">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-brand-navy">Notificaciones pendientes</h2>
              <button
                onClick={() => { setMostrandoNotis(false); setResultadoReset(null) }}
                className="text-gray-400 hover:text-brand-navy text-xl leading-none font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {resultadoReset && !resultadoReset.soloActivar && (
              <div className="bg-green-50 border border-green-200 rounded-[16px] p-5 text-center">
                <div className="text-green-800 font-bold text-base mb-1">Contraseña restablecida</div>
                <div className="text-green-700 text-xs font-semibold">{resultadoReset.usuario}</div>
                <div className="text-green-600/80 text-[11px] mb-3">{resultadoReset.correo}</div>
                <div className="bg-white border border-green-200 rounded-xl p-4 shadow-sm">
                  <div className="text-[10px] text-gray-500 mb-1 font-bold uppercase tracking-wider">Nueva contraseña temporal</div>
                  <div className="text-lg font-mono font-bold text-brand-navy select-all bg-gray-50 py-1.5 rounded">
                    {resultadoReset.nuevaPassword}
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 mt-3 font-medium">
                  El usuario debe usar esta contraseña temporal en su próximo inicio de sesión.
                </p>
                <button
                  onClick={() => setResultadoReset(null)}
                  className="mt-4 text-xs font-bold text-green-800 hover:underline cursor-pointer"
                >
                  Aceptar y cerrar
                </button>
              </div>
            )}

            {resultadoReset && resultadoReset.soloActivar && (
              <div className="bg-brand-bg-light border border-brand-medium/20 rounded-[16px] p-5 text-center">
                <div className="text-brand-navy font-bold text-base mb-1">Cuenta activada</div>
                <div className="text-brand-medium text-xs font-semibold">{resultadoReset.usuario}</div>
                <div className="text-brand-medium/80 text-[11px] mb-3">{resultadoReset.correo}</div>
                <p className="text-[10px] text-gray-400 mt-2">El usuario ya puede intentar iniciar sesión con su contraseña actual.</p>
                <button
                  onClick={() => setResultadoReset(null)}
                  className="mt-4 text-xs font-bold text-brand-navy hover:underline cursor-pointer"
                >
                  Aceptar y cerrar
                </button>
              </div>
            )}

            {!resultadoReset && solicitudes.length === 0 && (
              <div className="text-center py-10">
                <p className="text-gray-400 text-xs font-semibold">No hay notificaciones ni solicitudes pendientes</p>
              </div>
            )}

            {!resultadoReset && solicitudes.map(s => (
              <div key={s.id} className="border border-gray-150 rounded-[16px] p-4.5 mb-3 bg-brand-bg-light">
                <div className="flex flex-col gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-brand-navy text-xs">Solicitud de {s.solicitante.nombre}</div>
                    <div className="text-[10px] text-brand-medium font-medium">{s.solicitante.correo}</div>
                    <div className="text-[9px] text-gray-400 mt-1 font-semibold">{new Date(s.creadoEn).toLocaleString('es-PE')}</div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => resolver(s.id)}
                      disabled={resolviendo === s.id}
                      className="flex-shrink-0 bg-brand-orange hover:bg-brand-orange/90 text-white px-3.5 py-2 rounded-full text-[10px] font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {resolviendo === s.id ? '...' : 'Restablecer'}
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const res = await api.post('/reset/' + s.id + '/activar')
                          setResultadoReset({ ...res.data, soloActivar: true })
                          setSolicitudes(prev => prev.filter(x => x.id !== s.id))
                          setPendientesCount(prev => Math.max(0, prev - 1))
                        } catch (err) {
                          console.error(err)
                        }
                      }}
                      disabled={resolviendo === s.id}
                      className="flex-shrink-0 bg-brand-lime text-brand-navy px-3.5 py-2 rounded-full text-[10px] font-bold hover:bg-brand-lime/90 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      Activar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!colapsado && (
        <div
          className="fixed inset-0 bg-brand-navy/40 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setColapsado(true)}
        />
      )}

      <ChatLauncher />
    </>
  )
}
