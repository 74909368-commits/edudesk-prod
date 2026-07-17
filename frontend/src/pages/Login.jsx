import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function Login() {
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [modo, setModo] = useState('login')
  const [pregunta, setPregunta] = useState('')
  const [respuesta, setRespuesta] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [exitoMsg, setExitoMsg] = useState('')
  const [nombreUsuario, setNombreUsuario] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setCargando(true)
    setError('')
    try {
      const res = await api.post('/auth/login', { correo, password })
      login(res.data.usuario, res.data.token)
      const rol = res.data.usuario.rol
      if (rol === 'soporte' || rol === 'admin') {
        navigate('/soporte')
      } else {
        navigate('/mis-tickets')
      }
    } catch (err) {
      const data = err.response?.data
      if (data?.bloqueado) {
        setError(data.mensaje || 'Cuenta bloqueada.')
        if (data?.solicitudCreada) {
          setExitoMsg('Se ha generado una solicitud de recuperacion automatica. Un administrador la resolvera en breve.')
        }
      } else if (data?.intentosRestantes !== undefined) {
        setError('Correo o contraseña incorrectos. Te quedan ' + data.intentosRestantes + ' intento(s).')
      } else {
        setError('Correo o contraseña incorrectos')
      }
    } finally {
      setCargando(false)
    }
  }

  const handleRecuperar = async (e) => {
    e.preventDefault()
    setCargando(true)
    setError('')
    try {
      const res = await api.post('/auth/recuperar', { correo })
      if (!res.data.existe) {
        setError('No existe una cuenta con ese correo')
        return
      }
      if (res.data.esAdmin) {
        setNombreUsuario(res.data.nombre)
        setModo('solicitarReset')
        return
      }
      if (!res.data.tienePregunta) {
        setError('Este usuario no tiene pregunta de seguridad. Contacta a soporte para restablecer tu contraseña.')
        return
      }
      setPregunta(res.data.pregunta)
      setNombreUsuario(res.data.nombre)
      setModo('pregunta')
    } catch (err) {
      setError('Error al buscar la cuenta')
    } finally {
      setCargando(false)
    }
  }

  const handleVerificarRespuesta = async (e) => {
    e.preventDefault()
    setCargando(true)
    setError('')
    try {
      const res = await api.post('/auth/verificar-respuesta', { correo, respuesta })
      setResetToken(res.data.resetToken)
      setModo('nuevaPassword')
    } catch (err) {
      setError('Respuesta incorrecta. Intenta de nuevo.')
    } finally {
      setCargando(false)
    }
  }

  const handleSolicitarReset = async () => {
    setCargando(true)
    setError('')
    try {
      const res = await api.post('/reset/solicitar', { correo })
      setExitoMsg(res.data.mensaje)
      setModo('login')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar solicitud')
    } finally {
      setCargando(false)
    }
  }

  const handleRestablecer = async (e) => {
    e.preventDefault()
    if (nuevaPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }
    setCargando(true)
    setError('')
    try {
      await api.post('/auth/restablecer', { resetToken, nuevaPassword })
      setExitoMsg('Contraseña restablecida correctamente. Ya puedes iniciar sesión.')
      setModo('login')
      setPassword('')
      setRespuesta('')
      setNuevaPassword('')
      setPregunta('')
    } catch (err) {
      setError('El token expiró. Inicia el proceso de nuevo.')
      setModo('login')
      setCorreo('')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg-light flex items-center justify-center p-0 lg:p-6 font-sans">
      <div className="bg-white rounded-none lg:rounded-[24px] lg:shadow-xl w-full max-w-5xl min-h-[600px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-gray-150">
        
        {/* Left Panel - Brand Showcase */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-brand-navy via-brand-primary to-brand-medium p-12 text-white flex-col justify-between relative overflow-hidden">
          {/* Overlay elements resembling Innova Schools grid shapes */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-brand-lime/10 rounded-full blur-2xl pointer-events-none -ml-40 -mb-40"></div>
          
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <img 
                src="https://www.innovaschools.edu.pe/sites/default/files/logo-innova-horizontal%201.svg" 
                className="h-10 w-auto" 
                style={{ filter: 'brightness(0) invert(1)' }} 
                alt="Innova Schools Logo White" 
              />
            </div>
            
            <div className="mt-8 space-y-4">
              <span className="inline-block bg-brand-lime text-brand-navy text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full">
                Soporte v2.0
              </span>
              <h2 className="text-3xl font-extrabold leading-tight">
                Mesa de Ayuda Digital
              </h2>
              <p className="text-sm text-gray-200/90 leading-relaxed font-light">
                Bienvenido al centro integrado de soporte y gestión de incidencias de Innova Schools. Reporta, sigue y resuelve requerimientos de forma rápida.
              </p>
            </div>
          </div>
          
          <div className="relative z-10 space-y-6">
            <div className="border-l-4 border-brand-orange pl-4 py-1">
              <div className="text-2xl font-bold text-brand-lime">15 años</div>
              <div className="text-xs text-gray-200">Innovando en la educación del Perú</div>
            </div>
            
            <div className="text-[11px] text-gray-300/80">
              © {new Date().getFullYear()} EduDesk. Todos los derechos reservados.
            </div>
          </div>
        </div>

        {/* Right Panel - Form Container */}
        <div className="col-span-1 lg:col-span-7 flex flex-col justify-center p-8 lg:p-14 bg-white">
          <div className="max-w-md mx-auto w-full">
            
            {/* Header info */}
            <div className="text-center lg:text-left mb-8">
              <div className="flex justify-center lg:justify-start mb-6">
                <img 
                  src="https://www.innovaschools.edu.pe/sites/default/files/logo-innova-horizontal%201.svg" 
                  className="h-12 w-auto" 
                  alt="Innova Schools Logo" 
                />
              </div>
              <h1 className="text-2xl font-extrabold text-brand-navy tracking-tight">EduDesk</h1>
              <p className="text-xs text-brand-medium font-medium mt-1 uppercase tracking-wide">Sistema de Gestión de Incidencias</p>
            </div>

            {exitoMsg && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3.5 mb-6 text-center shadow-sm">
                <span className="font-semibold">¡Completado!</span> {exitoMsg}
              </div>
            )}

            {/* Login Mode */}
            {modo === 'login' && (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-brand-navy uppercase tracking-wider mb-1.5">Correo institucional</label>
                  <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)}
                    placeholder="correo@innova.edu.pe" required
                    className="w-full border border-gray-200 rounded-[12px] bg-brand-bg-light px-4 py-3 text-sm focus:outline-none focus:border-brand-medium focus:ring-4 focus:ring-brand-medium/5 transition-all text-brand-dark" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-navy uppercase tracking-wider mb-1.5">Contraseña</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" required
                    className="w-full border border-gray-200 rounded-[12px] bg-brand-bg-light px-4 py-3 text-sm focus:outline-none focus:border-brand-medium focus:ring-4 focus:ring-brand-medium/5 transition-all text-brand-dark" />
                </div>
                
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-650 text-xs rounded-xl p-3.5 font-medium">{error}</div>
                )}
                
                <div className="pt-2">
                  <button type="submit" disabled={cargando}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-200 disabled:opacity-60 shadow-md hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-brand-orange/20 cursor-pointer">
                    {cargando ? 'Ingresando...' : 'Ingresar al Portal'}
                  </button>
                </div>
                
                <div className="text-center pt-2">
                  <button type="button" onClick={() => { setModo('recuperar'); setError('') }}
                    className="text-xs text-brand-medium hover:text-brand-navy font-semibold transition-colors focus:outline-none underline cursor-pointer">
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              </form>
            )}

            {/* Recuperar Mode */}
            {modo === 'recuperar' && (
              <form onSubmit={handleRecuperar} className="space-y-5">
                <div className="text-center lg:text-left mb-2">
                  <div className="text-lg font-bold text-brand-navy font-sans">Recuperar contraseña</div>
                  <p className="text-xs text-gray-500 mt-1">Ingresa tu correo institucional asignado para verificar tu identidad.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-navy uppercase tracking-wider mb-1.5">Correo</label>
                  <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)}
                    placeholder="correo@innova.edu.pe" required
                    className="w-full border border-gray-200 rounded-[12px] bg-brand-bg-light px-4 py-3 text-sm focus:outline-none focus:border-brand-medium focus:ring-4 focus:ring-brand-medium/5 transition-all text-brand-dark" />
                </div>
                
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl p-3.5 font-medium">{error}</div>
                )}
                
                <div className="pt-2 space-y-3">
                  <button type="submit" disabled={cargando}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-200 disabled:opacity-60 shadow-md cursor-pointer hover:shadow-lg">
                    {cargando ? 'Verificando...' : 'Verificar Cuenta'}
                  </button>
                  <button type="button" onClick={() => { setModo('login'); setError('') }}
                    className="w-full text-center text-xs text-gray-500 hover:text-brand-navy font-semibold transition-colors mt-2 cursor-pointer">
                    Volver al inicio de sesión
                  </button>
                </div>
              </form>
            )}

            {/* Solicitar Reset Mode */}
            {modo === 'solicitarReset' && (
              <div className="space-y-5">
                <div className="text-center lg:text-left mb-2">
                  <div className="text-lg font-bold text-brand-navy">Solicitar restablecimiento</div>
                  <p className="text-xs text-gray-600 mt-2 font-semibold">Estimado(a) {nombreUsuario},</p>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">Como personal administrativo/soporte de EduDesk, no dispones de una pregunta de seguridad básica. Solicita a otro administrador habilitar tu cuenta o reasignarte credenciales temporales.</p>
                </div>
                
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl p-3.5 font-medium">{error}</div>
                )}
                
                <div className="pt-2 space-y-3">
                  <button onClick={handleSolicitarReset} disabled={cargando}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-200 disabled:opacity-60 shadow-md cursor-pointer">
                    {cargando ? 'Enviando solicitud...' : 'Enviar Solicitud al Equipo'}
                  </button>
                  <button type="button" onClick={() => { setModo('login'); setError('') }}
                    className="w-full text-center text-xs text-gray-500 hover:text-brand-navy font-semibold transition-colors cursor-pointer">
                    Volver al inicio de sesión
                  </button>
                </div>
              </div>
            )}

            {/* Pregunta Mode */}
            {modo === 'pregunta' && (
              <form onSubmit={handleVerificarRespuesta} className="space-y-5">
                <div className="text-center lg:text-left mb-2">
                  <div className="text-lg font-bold text-brand-navy">Pregunta de seguridad</div>
                  <p className="text-xs text-gray-500 mt-1 font-sans">Hola {nombreUsuario}, por favor responde la siguiente pregunta cargada en tu perfil:</p>
                </div>
                <div className="bg-brand-bg-light border border-gray-150 rounded-xl p-4 text-center">
                  <p className="text-sm font-semibold text-brand-navy">{pregunta}</p>
                </div>
                <div>
                  <input type="text" value={respuesta} onChange={(e) => setRespuesta(e.target.value)}
                    placeholder="Tu respuesta secreta..." required
                    className="w-full border border-gray-200 rounded-[12px] bg-brand-bg-light px-4 py-3 text-sm focus:outline-none focus:border-brand-medium focus:ring-4 focus:ring-brand-medium/5 transition-all text-brand-dark" />
                </div>
                
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl p-3.5 font-medium">{error}</div>
                )}
                
                <div className="pt-2 space-y-3">
                  <button type="submit" disabled={cargando}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-200 disabled:opacity-60 shadow-md cursor-pointer">
                    {cargando ? 'Verificando...' : 'Verificar Respuesta'}
                  </button>
                  <button type="button" onClick={() => { setModo('recuperar'); setError('') }}
                    className="w-full text-center text-xs text-gray-500 hover:text-brand-navy font-semibold transition-colors cursor-pointer">
                    Volver
                  </button>
                </div>
              </form>
            )}

            {/* Nueva Password Mode */}
            {modo === 'nuevaPassword' && (
              <form onSubmit={handleRestablecer} className="space-y-5">
                <div className="text-center lg:text-left mb-2">
                  <div className="text-lg font-bold text-brand-navy">Nueva contraseña</div>
                  <p className="text-xs text-gray-500 mt-1">Crea una contraseña segura de acceso (mínimo 6 caracteres).</p>
                </div>
                <div>
                  <input type="password" value={nuevaPassword} onChange={(e) => setNuevaPassword(e.target.value)}
                    placeholder="Nueva contraseña (min. 6 caracteres)" required minLength={6}
                    className="w-full border border-gray-200 rounded-[12px] bg-brand-bg-light px-4 py-3 text-sm focus:outline-none focus:border-brand-medium focus:ring-4 focus:ring-brand-medium/5 transition-all text-brand-dark" />
                </div>
                
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-650 text-xs rounded-xl p-3.5 font-medium">{error}</div>
                )}
                
                <div className="pt-2">
                  <button type="submit" disabled={cargando}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 px-6 rounded-full transition-all duration-200 disabled:opacity-60 shadow-md cursor-pointer">
                    {cargando ? 'Guardando...' : 'Restablecer contraseña'}
                  </button>
                </div>
              </form>
            )}

            {/* System label for mobile */}
            <div className="mt-12 text-center lg:hidden space-y-4">
              <p className="text-[10px] text-gray-400">
                Línea de soporte EduDesk v2 · Innova Schools
              </p>
            </div>
            
          </div>
        </div>

      </div>
    </div>
  )
}
