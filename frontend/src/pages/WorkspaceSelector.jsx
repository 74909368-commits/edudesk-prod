import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { cachedRequest } from '../utils/cache'
import TopNotifications from '../components/TopNotifications'

const REGIONES_PLAN = [
  { nombre: 'Region 1', estado: 'Disponible', descripcion: 'Sedes activas y configurables.' },
  { nombre: 'Region 2', estado: 'En desarrollo', descripcion: 'Pronto disponible en el portal.' },
  { nombre: 'Region 3', estado: 'En desarrollo', descripcion: 'Pronto disponible en el portal.' },
  { nombre: 'Region 4', estado: 'En desarrollo', descripcion: 'Pronto disponible en el portal.' },
  { nombre: 'Region 5', estado: 'En desarrollo', descripcion: 'Pronto disponible en el portal.' },
]

export default function WorkspaceSelector() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const [sedes, setSedes] = useState([])
  const [selectedRegion, setSelectedRegion] = useState('Region 1')
  const [selectedSedeId, setSelectedSedeId] = useState(usuario?.sedeId || '')
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    cachedRequest(async () => {
      const res = await api.get('/sedes')
      return res.data
    }, 'sedes:list:v1')
      .then(setSedes)
      .catch(() => setError('No se pudo cargar la lista de sedes'))
  }, [])

  useEffect(() => {
    setSelectedSedeId(usuario?.sedeId || '')
  }, [usuario])

  const sedesRegion1 = useMemo(
    () => sedes.filter(s => (s.region || 'Region 1') === 'Region 1').sort((a, b) => a.nombre.localeCompare(b.nombre)),
    [sedes]
  )

  const regionesConDatos = useMemo(() => {
    const counts = sedes.reduce((acc, sede) => {
      const key = sede.region || 'Region 1'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})

    return REGIONES_PLAN.map(region => ({
      ...region,
      sedes: counts[region.nombre] || 0,
      activa: region.nombre === 'Region 1'
    }))
  }, [sedes])

  const sedeActual = sedes.find(s => s.id === usuario?.sedeId)
  const sedeSeleccionada = sedes.find(s => s.id === parseInt(selectedSedeId))
  const puedeEditar = usuario && ['admin', 'directivo', 'jefe_soporte'].includes(usuario.rol)

  const guardar = async () => {
    if (!usuario?.id) return
    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      const payload = {}

      if (['admin', 'directivo'].includes(usuario.rol)) {
        payload.region = selectedRegion || 'Region 1'
        payload.sedeId = selectedSedeId ? parseInt(selectedSedeId) : null
      } else if (usuario.rol === 'jefe_soporte') {
        payload.region = usuario.region || 'Region 1'
        payload.sedeId = selectedSedeId ? parseInt(selectedSedeId) : null
      } else if (usuario.rol === 'soporte') {
        setError('Tu workspace esta fijo por rol y no se puede cambiar desde aqui.')
        return
      }

      const res = await api.patch(`/usuarios/${usuario.id}`, payload)
      const updatedUser = { ...usuario, ...res.data.usuario }
      localStorage.setItem('usuario', JSON.stringify(updatedUser))
      setMensaje('Configuracion guardada. Actualizando...')
      setTimeout(() => window.location.reload(), 700)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar la configuracion')
    } finally {
      setGuardando(false)
    }
  }

  const seleccionarRegion = (nombreRegion) => {
    if (!puedeEditar) return
    setSelectedRegion(nombreRegion)
    if (nombreRegion !== 'Region 1') {
      setSelectedSedeId('')
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8fb] flex overflow-hidden">
      <Sidebar titulo="Configuración" />
      <TopNotifications />

      <div className="flex-1 ml-0 lg:ml-64 h-screen overflow-y-auto lg:overflow-hidden">
        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-6 py-4 shadow flex justify-between items-center gap-4">
          <div>
            <span className="font-extrabold text-xs tracking-wider uppercase">Configuración del Workspace</span>
            <p className="text-[11px] text-white/80 mt-1">Selecciona región y sede mediante tarjetas, sin saturar la pantalla.</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full text-xs font-bold transition"
          >
            Volver
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-4 lg:py-6 space-y-4 lg:space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm p-5">
              <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">Usuario</div>
              <div className="text-lg font-black text-brand-navy">{usuario?.nombre || 'Sesion activa'}</div>
              <div className="text-sm text-gray-500 mt-1">{usuario?.rol || '-'}</div>
            </div>
            <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm p-5">
              <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">Workspace actual</div>
              <div className="text-lg font-black text-brand-navy">{usuario?.region || 'Region 1'}</div>
              <div className="text-sm text-gray-500 mt-1">{sedeActual?.nombre || 'Sin sede asignada'}</div>
            </div>
            <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm p-5">
              <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">Objetivo</div>
              <div className="text-sm text-gray-600 leading-relaxed">
                En esta pantalla eliges la region y la sede desde tarjetas. Las regiones 2 a 5 quedan visibles como desarrollo futuro.
              </div>
            </div>
          </div>

          {mensaje && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3 font-medium">
              {mensaje}
            </div>
          )}

          <div className="bg-white rounded-[28px] border border-gray-150 shadow-sm p-6 lg:p-8">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
              <div>
                <h1 className="text-2xl font-black text-brand-navy">Apartado de configuracion</h1>
                <p className="text-sm text-gray-500 mt-2 max-w-2xl">
                  Esto ya no se ve como un popup. Es una página separada para entrar, elegir región y luego seleccionar la sede con tarjetas.
                </p>
              </div>

              {!puedeEditar && (
                <div className="bg-amber-50 border border-amber-200 rounded-[18px] px-4 py-3 text-sm text-amber-900">
                  Tu workspace solo es informativo.
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-3">Regiones</div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
                  {regionesConDatos.map(region => (
                    <button
                      key={region.nombre}
                      onClick={() => seleccionarRegion(region.nombre)}
                      disabled={!puedeEditar || !region.activa}
                      className={
                        'text-left rounded-[22px] border p-4 transition shadow-sm ' +
                        (selectedRegion === region.nombre
                          ? 'bg-brand-navy text-white border-brand-navy'
                          : region.activa
                            ? 'bg-white hover:bg-gray-50 border-gray-150'
                            : 'bg-gray-50 border-dashed border-gray-200 text-gray-400 cursor-not-allowed')
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black text-sm">{region.nombre}</div>
                        <span className={
                          'text-[10px] uppercase font-black px-2 py-1 rounded-full ' +
                          (region.activa
                            ? selectedRegion === region.nombre
                              ? 'bg-white/15 text-white'
                              : 'bg-brand-lime/20 text-brand-primary'
                            : 'bg-gray-200 text-gray-500')
                        }>
                          {region.estado}
                        </span>
                      </div>
                      <p className={'text-xs mt-2 leading-relaxed ' + (selectedRegion === region.nombre ? 'text-white/80' : 'text-gray-500')}>
                        {region.descripcion}
                      </p>
                      <div className={'mt-3 text-[10px] uppercase tracking-widest font-black ' + (selectedRegion === region.nombre ? 'text-white/70' : 'text-gray-400')}>
                        {region.activa ? `${region.sedes} sede(s)` : 'En proceso'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest font-black text-gray-400">Sedes de Region 1</div>
                    <h2 className="text-lg font-black text-brand-navy">Tarjetas disponibles</h2>
                  </div>
                  <div className="text-xs text-gray-500">
                    {selectedRegion === 'Region 1' ? 'Selecciona una sede para aplicar el workspace' : 'Solo Region 1 tiene sedes activas'}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {sedesRegion1.map(sede => {
                    const activa = selectedSedeId ? parseInt(selectedSedeId) === sede.id : usuario?.sedeId === sede.id
                    return (
                      <button
                        key={sede.id}
                        onClick={() => {
                          if (!puedeEditar || selectedRegion !== 'Region 1') return
                          setSelectedRegion('Region 1')
                          setSelectedSedeId(String(sede.id))
                        }}
                        disabled={!puedeEditar || selectedRegion !== 'Region 1'}
                        className={
                          'text-left rounded-[24px] border p-4 transition shadow-sm ' +
                          (activa
                            ? 'bg-brand-primary text-white border-brand-primary'
                            : 'bg-white hover:bg-gray-50 border-gray-150')
                        }
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-black text-base">{sede.nombre}</div>
                            <div className={'text-xs mt-1 ' + (activa ? 'text-white/80' : 'text-gray-500')}>
                              {sede.region || 'Region 1'}
                            </div>
                          </div>
                          <span className={
                            'text-[10px] uppercase font-black px-2 py-1 rounded-full ' +
                            (activa ? 'bg-white/15 text-white' : 'bg-brand-lime/20 text-brand-primary')
                          }>
                            {activa ? 'Activa' : 'Seleccionar'}
                          </span>
                        </div>
                        <div className={'mt-4 text-xs leading-relaxed ' + (activa ? 'text-white/85' : 'text-gray-500')}>
                          {sede.direccion || 'Sede habilitada para soporte, tickets y seguimiento.'}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {selectedRegion !== 'Region 1' && (
                <div className="bg-amber-50 border border-amber-200 rounded-[20px] p-4 text-sm text-amber-900">
                  Region {selectedRegion.replace('Region ', '')} esta visible como futuro desarrollo. Hoy solo Region 1 tiene sedes disponibles.
                </div>
              )}
            </div>

            {error && (
              <div className="mt-5 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/nuevo-ticket')}
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-full text-xs font-bold transition"
              >
                Ir a Nuevo Ticket
              </button>
              <button
                onClick={guardar}
                disabled={guardando || !puedeEditar}
                className="bg-brand-navy hover:bg-brand-primary text-white px-4 py-2.5 rounded-full text-xs font-bold transition disabled:opacity-60"
              >
                {guardando ? 'Guardando...' : 'Guardar configuracion'}
              </button>
            </div>

            <div className="mt-6 rounded-[22px] bg-brand-bg-light border border-gray-150 p-4">
              <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">Vista previa</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div className="bg-white rounded-xl border border-gray-150 p-3">
                  <div className="text-gray-400 text-[10px] uppercase font-black">Region</div>
                  <div className="font-bold text-brand-navy mt-1">{selectedRegion}</div>
                </div>
                <div className="bg-white rounded-xl border border-gray-150 p-3">
                  <div className="text-gray-400 text-[10px] uppercase font-black">Sede</div>
                  <div className="font-bold text-brand-navy mt-1">{sedeSeleccionada?.nombre || 'Sin sede seleccionada'}</div>
                </div>
                <div className="bg-white rounded-xl border border-gray-150 p-3">
                  <div className="text-gray-400 text-[10px] uppercase font-black">Estado</div>
                  <div className="font-bold text-brand-navy mt-1">
                    {selectedRegion === 'Region 1' ? 'Activa' : 'En desarrollo'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
