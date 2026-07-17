import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'

// ─── Datos de plataformas según guía oficial ───────────────────────────────
const PLATAFORMAS = [
  {
    nombre: 'Pearson',
    icono: '📘',
    area: 'Inglés',
    color: 'from-teal-500 to-emerald-600',
    grados: '4.° a 10.° grado',
    queEs: 'Plataforma de inglés con actividades, ejercicios y evaluaciones digitales.',
    problemas: [
      'No puede iniciar sesión',
      'Olvidó su contraseña',
      'No aparece el curso',
      'No tiene acceso a la plataforma',
      'Pérdida de código o licencia',
    ],
    queHacer: 'Verifica que el correo sea el institucional. Si sigue fallando, crea un ticket indicando el grado y el código de licencia.',
    enlace: 'https://iam.pearson.com/auth/XUI/?realm=/pearson&service=AuthN#login/',
  },
  {
    nombre: 'Voxy',
    icono: '🎧',
    area: 'Inglés',
    color: 'from-purple-500 to-violet-600',
    grados: '11.° grado',
    queEs: 'Plataforma de inglés para 11.° grado: lectura, escritura, comprensión auditiva y conversación.',
    problemas: [
      'No puede ingresar',
      'Contraseña incorrecta',
      'No visualiza actividades',
      'Error al acceder al contenido',
    ],
    queHacer: 'Cierra sesión y vuelve a entrar. Si el problema persiste, crea un ticket con una captura del error.',
    enlace: 'https://app.voxy.com/v2/#/login',
  },
  {
    nombre: 'Khan Academy',
    icono: '📐',
    area: 'Matemática',
    color: 'from-green-500 to-emerald-700',
    grados: '4.° a 9.° grado',
    queEs: 'Plataforma de matemáticas con videos, ejercicios interactivos y seguimiento de progreso.',
    problemas: [
      'No puede ingresar',
      'No aparecen actividades',
      'Error al visualizar contenidos',
      'Problemas de sincronización',
    ],
    queHacer: 'Prueba otro navegador o modo incógnito. Si persiste, crea un ticket con el nombre del alumno y grado.',
    enlace: 'https://es.khanacademy.org',
  },
  {
    nombre: 'ALEKS',
    icono: '🧮',
    area: 'Matemática',
    color: 'from-amber-500 to-orange-600',
    grados: '10.° y 11.° grado',
    queEs: 'Plataforma de matemáticas personalizada que evalúa el nivel del estudiante y adapta las actividades.',
    problemas: [
      'Error de acceso',
      'Contraseña olvidada',
      'No aparecen actividades',
      'Problemas con la licencia',
    ],
    queHacer: 'Cierra y vuelve a entrar. Luego prueba en otro navegador. Si el error persiste, crea un ticket con el código de licencia.',
    enlace: 'https://latam.aleks.com',
  },
  {
    nombre: 'Beeverso',
    icono: '🐝',
    area: 'Comunicación',
    color: 'from-yellow-400 to-amber-600',
    grados: '4.° a 11.° grado',
    queEs: 'Plataforma de comunicación: comprensión lectora, producción de textos y habilidades de lenguaje.',
    problemas: [
      'No puede ingresar',
      'No visualiza actividades',
      'Error de acceso al contenido',
      'Problemas con licencias o códigos',
    ],
    queHacer: 'Verifica el usuario institucional. Si no resuelve, crea un ticket indicando el grado del alumno.',
    enlace: 'https://www.beeverso.org/es/',
  },
  {
    nombre: 'Elesapiens',
    icono: '🔬',
    area: 'Ciencias',
    color: 'from-sky-500 to-blue-700',
    grados: '4.°, 5.° y 6.° grado',
    queEs: 'Plataforma de ciencias con recursos interactivos, actividades y contenidos digitales.',
    problemas: [
      'No puede acceder',
      'No aparecen actividades',
      'Problemas de visualización',
      'Error de inicio de sesión',
    ],
    queHacer: 'Verifica que el grado sea 4.°, 5.° o 6.°. Si el alumno no tiene acceso, crea un ticket.',
    enlace: 'https://www.elesapiens.com',
  },
  {
    nombre: 'Google Workspace',
    icono: '📧',
    area: 'Cuenta institucional',
    color: 'from-blue-500 to-indigo-600',
    grados: 'Todos los grados',
    queEs: 'Cuenta institucional que da acceso a Gmail, Classroom, Meet, Drive, Documentos y Formularios.',
    problemas: [
      'Olvidó la contraseña',
      'No puede iniciar sesión',
      'Cuenta bloqueada',
      'Alumno nuevo sin cuenta institucional',
    ],
    queHacer: 'Usa la opción "Olvidé mi contraseña" con el correo institucional. Si la cuenta está bloqueada o es nueva, crea un ticket.',
    enlace: 'https://workspace.google.com',
  },
  {
    nombre: 'Google Classroom',
    icono: '🏫',
    area: 'Aula virtual',
    color: 'from-green-600 to-teal-700',
    grados: 'Todos los grados',
    queEs: 'Aula virtual para recibir tareas, entregar trabajos, revisar calificaciones y comunicarse con el docente.',
    problemas: [
      'No aparece una clase',
      'No puede entregar tareas',
      'No visualiza cursos',
      'Error de acceso',
    ],
    queHacer: 'Verifica que el curso haya sido publicado por el docente. Si no aparece, crea un ticket indicando el curso y el docente.',
    enlace: 'https://classroom.google.com',
  },
  {
    nombre: 'Innova Family',
    icono: '👨‍👩‍👧',
    area: 'Comunicación con familias',
    color: 'from-rose-500 to-red-600',
    grados: 'Familias y padres',
    queEs: 'Plataforma para que los padres consulten información académica y comunicaciones del colegio.',
    problemas: [
      'Error de acceso',
      'Contraseña olvidada',
      'Problemas de visualización de información',
    ],
    queHacer: 'Usa "Recuperar contraseña" con el correo registrado. Si falla, crea un ticket con el DNI del padre o apoderado.',
    enlace: 'https://innovafamily.pe',
  },
]

// Tabla de referencia rápida: qué plataforma según curso/área
const TABLA_REFERENCIA = [
  { cursoArea: 'Inglés (4.° a 10.°)', plataforma: 'Pearson' },
  { cursoArea: 'Inglés (11.°)', plataforma: 'Voxy' },
  { cursoArea: 'Matemática (4.° a 9.°)', plataforma: 'Khan Academy' },
  { cursoArea: 'Matemática (10.° y 11.°)', plataforma: 'ALEKS' },
  { cursoArea: 'Comunicación (4.° a 11.°)', plataforma: 'Beeverso' },
  { cursoArea: 'Ciencias (4.°, 5.° y 6.°)', plataforma: 'Elesapiens' },
  { cursoArea: 'Correo institucional', plataforma: 'Google Workspace' },
  { cursoArea: 'Tareas y clases virtuales', plataforma: 'Google Classroom' },
  { cursoArea: 'Comunicación con familias', plataforma: 'Innova Family' },
]

const AREAS = ['Todas', 'Inglés', 'Matemática', 'Comunicación', 'Ciencias', 'Cuenta institucional', 'Aula virtual', 'Comunicación con familias']

const ACCESOS_CONFIG = [
  { label: 'Sedes', path: '/admin/sedes', icon: '🏛️' },
  { label: 'Usuarios', path: '/admin/usuarios', icon: '👥' },
  { label: 'Tipos', path: '/admin/tipos', icon: '🏷️' },
  { label: 'Permisos', path: '/admin/permisos', icon: '🔐' },
]

export default function BaseConocimiento() {
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [filtro, setFiltro] = useState('')
  const [areaSeleccionada, setAreaSeleccionada] = useState('Todas')
  const [seleccion, setSeleccion] = useState(PLATAFORMAS[0])
  const [verTabla, setVerTabla] = useState(false)

  const plataformasFiltradas = useMemo(() => {
    const q = filtro.trim().toLowerCase()
    return PLATAFORMAS.filter(p => {
      const coincideArea = areaSeleccionada === 'Todas' || p.area === areaSeleccionada
      const coincideTexto =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.grados.toLowerCase().includes(q) ||
        p.problemas.some(pr => pr.toLowerCase().includes(q))
      return coincideArea && coincideTexto
    })
  }, [filtro, areaSeleccionada])

  const mostrarConfiguracion = ['admin', 'soporte', 'jefe_soporte'].includes(usuario?.rol)

  return (
    <div className="min-h-screen bg-[#f5f7fb] flex">
      <Sidebar titulo="Guía de plataformas" />

      <div className="flex-1 ml-0 lg:ml-64 h-screen flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-navy to-brand-primary text-white px-5 py-3.5 shadow shrink-0">
          <div className="max-w-6xl mx-auto flex flex-col gap-1">
            <span className="font-extrabold text-xs tracking-[0.22em] uppercase">Guía de plataformas educativas</span>
            <p className="text-[11px] text-white/80">
              Identifica la plataforma con problema antes de abrir un ticket. Elige una tarjeta y sigue los pasos.
            </p>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 py-5 space-y-4">

            {/* Buscador + filtro por área */}
            <div className="bg-white rounded-[22px] border border-gray-150 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
              <input
                value={filtro}
                onChange={e => setFiltro(e.target.value)}
                placeholder="Buscar plataforma, área o problema..."
                className="flex-1 border border-gray-300 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={areaSeleccionada}
                onChange={e => setAreaSeleccionada(e.target.value)}
                className="border border-gray-300 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {AREAS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>

            {/* Acciones rápidas */}
            <div className="bg-white rounded-[22px] border border-gray-150 shadow-sm p-3 flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/nuevo-ticket')}
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-brand-navy hover:bg-brand-navy hover:text-white transition"
              >
                <span>➕</span><span>Nuevo ticket</span>
              </button>
              <button
                onClick={() => navigate('/mis-tickets')}
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-brand-navy hover:bg-brand-navy hover:text-white transition"
              >
                <span>🎫</span><span>Mis tickets</span>
              </button>
              <button
                onClick={() => setVerTabla(v => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-brand-lime/40 bg-brand-lime/10 px-3 py-2 text-[11px] font-bold text-brand-navy hover:bg-brand-lime/20 transition"
              >
                <span>📋</span><span>{verTabla ? 'Ocultar tabla' : 'Ver tabla de referencia'}</span>
              </button>
              {mostrarConfiguracion && ACCESOS_CONFIG.map(item => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-lime/40 bg-brand-lime/10 px-3 py-2 text-[11px] font-bold text-brand-navy hover:bg-brand-lime/20 transition"
                >
                  <span>{item.icon}</span><span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Tabla de referencia rápida (colapsable) */}
            {verTabla && (
              <div className="bg-white rounded-[22px] border border-gray-150 shadow-sm p-4 overflow-x-auto">
                <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-3">
                  Tabla de referencia — ¿No sabes qué plataforma seleccionar?
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left text-[10px] uppercase tracking-widest font-black text-gray-400 pb-2">Curso / Área</th>
                      <th className="text-left text-[10px] uppercase tracking-widest font-black text-gray-400 pb-2">Plataforma</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TABLA_REFERENCIA.map(r => (
                      <tr key={r.cursoArea} className="border-b border-gray-50 hover:bg-brand-bg-light cursor-pointer transition" onClick={() => {
                        const p = PLATAFORMAS.find(p => p.nombre === r.plataforma)
                        if (p) { setSeleccion(p); setAreaSeleccionada('Todas'); setFiltro('') }
                        setVerTabla(false)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}>
                        <td className="py-2 text-gray-600 font-medium">{r.cursoArea}</td>
                        <td className="py-2 font-black text-brand-navy">{r.plataforma}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Grid de tarjetas + panel de detalle */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
              {/* Tarjetas */}
              <div>
                {plataformasFiltradas.length === 0 ? (
                  <div className="bg-white rounded-[22px] border border-gray-150 p-8 text-center text-gray-400 text-sm">
                    No se encontraron plataformas con ese criterio.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {plataformasFiltradas.map(plat => (
                      <button
                        key={plat.nombre}
                        onClick={() => setSeleccion(plat)}
                        className={
                          'text-left rounded-[22px] border p-4 transition shadow-sm ' +
                          (seleccion.nombre === plat.nombre
                            ? 'bg-brand-navy text-white border-brand-navy'
                            : 'bg-white hover:bg-gray-50 border-gray-150 text-gray-800')
                        }
                      >
                        {/* Cabecera de tarjeta */}
                        <div className={`rounded-[16px] p-3 bg-gradient-to-r ${plat.color} text-white flex items-center gap-3 mb-3`}>
                          <span className="text-2xl bg-white/20 w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                            {plat.icono}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-sm truncate">{plat.nombre}</div>
                            <div className="text-[10px] opacity-90">{plat.area}</div>
                          </div>
                        </div>
                        <div className="text-xs font-bold">{plat.grados}</div>
                        <div className={
                          'text-[11px] mt-1 line-clamp-2 ' +
                          (seleccion.nombre === plat.nombre ? 'text-white/75' : 'text-gray-500')
                        }>
                          {plat.queEs}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Panel de detalle (sticky en desktop) */}
              <div className="xl:sticky xl:top-4 self-start">
                <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm p-5">
                  {/* Encabezado del detalle */}
                  <div className={`rounded-[18px] p-4 bg-gradient-to-r ${seleccion.color} text-white flex items-center gap-3 mb-4`}>
                    <span className="text-3xl bg-white/20 w-12 h-12 rounded-full flex items-center justify-center shrink-0">
                      {seleccion.icono}
                    </span>
                    <div>
                      <div className="font-black text-lg">{seleccion.nombre}</div>
                      <div className="text-[11px] opacity-90">{seleccion.area} · {seleccion.grados}</div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-[16px] bg-brand-bg-light border border-gray-150 p-3">
                      <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-1">¿Para qué sirve?</div>
                      <p className="text-sm text-gray-700">{seleccion.queEs}</p>
                    </div>

                    <div className="rounded-[16px] bg-brand-bg-light border border-gray-150 p-3">
                      <div className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-2">Problemas frecuentes</div>
                      <ul className="space-y-1">
                        {seleccion.problemas.map(pr => (
                          <li key={pr} className="flex items-start gap-2 text-sm text-gray-700">
                            <span className="text-brand-orange mt-0.5 text-xs">●</span>
                            <span>{pr}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-[16px] bg-brand-lime/10 border border-brand-lime/30 p-3">
                      <div className="text-[10px] uppercase tracking-widest font-black text-brand-primary mb-1">¿Qué hacer?</div>
                      <p className="text-sm text-brand-navy font-medium">{seleccion.queHacer}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      onClick={() => navigate('/nuevo-ticket')}
                      className="w-full bg-brand-navy hover:bg-brand-primary text-white px-4 py-3 rounded-full text-xs font-black transition"
                    >
                      Crear ticket para {seleccion.nombre}
                    </button>
                    {seleccion.enlace && (
                      <a
                        href={seleccion.enlace}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full block text-center bg-white border border-gray-200 text-brand-navy hover:bg-gray-50 px-4 py-3 rounded-full text-xs font-black transition"
                      >
                        Abrir {seleccion.nombre} →
                      </a>
                    )}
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
