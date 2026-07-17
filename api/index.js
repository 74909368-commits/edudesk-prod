const express = require('express')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')
require('dotenv').config()

const prisma = new PrismaClient()
const app = express()
app.use(cors({ origin: true, credentials: true }))
app.use(express.json())

const MAX_INTENTOS = 3
const TIEMPO_BLOQUEO = 30 * 60 * 1000
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

// ====== MIDDLEWARE ======
const verificarToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Token requerido' })
  try {
    req.usuario = jwt.verify(token, JWT_SECRET)
    next()
  } catch (e) {
    return res.status(401).json({ error: 'Token invalido' })
  }
}

const verificarRol = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol))
    return res.status(403).json({ error: 'No tienes permiso' })
  next()
}

// Cache permisos
const permCache = new Map()
const verificarPermiso = (accion) => async (req, res, next) => {
  if (!req.usuario) return res.status(401).json({ error: 'Token requerido' })
  try {
    const key = req.usuario.rol + ':' + accion
    if (!permCache.has(key)) {
      const p = await prisma.permiso.findUnique({ where: { rol_accion: { rol: req.usuario.rol, accion } } })
      permCache.set(key, p?.activo || false)
    }
    if (!permCache.get(key)) return res.status(403).json({ error: 'No tienes permiso' })
    next()
  } catch (e) { return res.status(500).json({ error: 'Error al verificar permisos' }) }
}

const inferirAlumnoParaUsuario = async (usuario) => {
  if (!usuario) return null

  if (usuario.rol === 'padre') {
    const vinculos = await prisma.padreAlumno.findMany({
      where: { padreId: usuario.id },
      select: { alumnoId: true }
    })
    if (vinculos.length === 1) return vinculos[0].alumnoId
  }

  if (usuario.rol === 'estudiante') {
    const porNombre = await prisma.alumno.findFirst({
      where: {
        activo: true,
        nombre: { equals: usuario.nombre, mode: 'insensitive' }
      },
      select: { id: true }
    })
    if (porNombre) return porNombre.id

    if (usuario.grado && usuario.seccion) {
      const porCurso = await prisma.alumno.findFirst({
        where: {
          activo: true,
          curso: { grado: usuario.grado, seccion: usuario.seccion }
        },
        select: { id: true },
        orderBy: { nombre: 'asc' }
      })
      if (porCurso) return porCurso.id
    }
  }

  return null
}

// ====== AUTH ======
app.post('/api/auth/login', async (req, res) => {
  const { correo, password } = req.body
  if (!correo || !password) return res.status(400).json({ error: 'Correo y contrasena requeridos' })
  try {
    const usuario = await prisma.usuario.findUnique({ where: { correo } })
    if (!usuario || !usuario.activo) return res.status(401).json({ error: 'Credenciales invalidas' })

    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
      const pendiente = await prisma.solicitudReset.findFirst({ where: { solicitanteId: usuario.id, estado: 'pendiente' } })
      return res.status(403).json({ error: 'Cuenta bloqueada', mensaje: pendiente ? 'Ya enviamos una solicitud de recuperacion.' : 'Cuenta bloqueada temporalmente.', bloqueado: true, solicitudCreada: !!pendiente })
    }
    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta <= new Date()) {
      await prisma.usuario.update({ where: { id: usuario.id }, data: { intentosFallidos: 0, bloqueadoHasta: null } })
    }

    const valido = await bcrypt.compare(password, usuario.password)
    if (!valido) {
      const nuevos = (usuario.intentosFallidos || 0) + 1
      if (nuevos >= MAX_INTENTOS) {
        await prisma.usuario.update({ where: { id: usuario.id }, data: { intentosFallidos: nuevos, bloqueadoHasta: new Date(Date.now() + TIEMPO_BLOQUEO) } })
        const existente = await prisma.solicitudReset.findFirst({ where: { solicitanteId: usuario.id, estado: 'pendiente' } })
        if (!existente) await prisma.solicitudReset.create({ data: { solicitanteId: usuario.id } })
        return res.status(403).json({ error: 'Cuenta bloqueada', mensaje: 'Se genero una solicitud de recuperacion.', bloqueado: true, solicitudCreada: true })
      }
      await prisma.usuario.update({ where: { id: usuario.id }, data: { intentosFallidos: nuevos } })
      return res.status(401).json({ error: 'Credenciales invalidas', intentosRestantes: MAX_INTENTOS - nuevos })
    }

    await prisma.usuario.update({ where: { id: usuario.id }, data: { intentosFallidos: 0, bloqueadoHasta: null } })
    const token = jwt.sign({ id: usuario.id, rol: usuario.rol, nombre: usuario.nombre, correo: usuario.correo }, JWT_SECRET, { expiresIn: '8h' })
    res.json({ token, usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, grado: usuario.grado, seccion: usuario.seccion, cursoId: usuario.cursoId } })
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error al iniciar sesion' }) }
})

app.post('/api/auth/recuperar', async (req, res) => {
  const { correo } = req.body
  if (!correo) return res.status(400).json({ error: 'Correo requerido' })
  try {
    const u = await prisma.usuario.findUnique({ where: { correo }, select: { id: true, preguntaSeguridad: true, nombre: true, rol: true } })
    if (!u) return res.json({ existe: false })
    if (u.rol === 'admin' || u.rol === 'soporte') return res.json({ existe: true, esAdmin: true })
    if (!u.preguntaSeguridad) return res.json({ existe: true, tienePregunta: false })
    res.json({ existe: true, tienePregunta: true, pregunta: u.preguntaSeguridad, nombre: u.nombre })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/auth/verificar-respuesta', async (req, res) => {
  const { correo, respuesta } = req.body
  try {
    const u = await prisma.usuario.findUnique({ where: { correo }, select: { id: true, respuestaSeguridad: true } })
    if (!u || !u.respuestaSeguridad) return res.status(400).json({ error: 'Sin pregunta configurada' })
    if (respuesta.toLowerCase().trim() !== u.respuestaSeguridad.toLowerCase().trim()) return res.status(400).json({ error: 'Respuesta incorrecta' })
    const rt = jwt.sign({ id: u.id, tipo: 'reset' }, JWT_SECRET, { expiresIn: '15m' })
    res.json({ valido: true, resetToken: rt })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/auth/restablecer', async (req, res) => {
  const { resetToken, nuevaPassword } = req.body
  try {
    const d = jwt.verify(resetToken, JWT_SECRET)
    if (d.tipo !== 'reset') return res.status(400).json({ error: 'Token invalido' })
    await prisma.usuario.update({ where: { id: d.id }, data: { password: await bcrypt.hash(nuevaPassword, 10) } })
    res.json({ mensaje: 'Contrasena restablecida' })
  } catch (e) { res.status(400).json({ error: 'Token expirado' }) }
})

// ====== TICKETS ======
app.get('/api/tickets', verificarToken, async (req, res) => {
  const { estado, plataforma, grado, sedeId } = req.query
  const usuario = req.usuario
  try {
    let where = {}
    if (!['soporte', 'jefe_soporte', 'admin'].includes(usuario.rol)) where.reportanteId = usuario.id
    if (estado) where.estado = estado
    if (plataforma) where.plataforma = plataforma
    if (grado) where.alumno = { curso: { grado } }

    if (sedeId) {
      const parsedSedeId = parseInt(sedeId)
      if (usuario.rol === 'soporte') {
        const activeSedeId = usuario.sedeId || parsedSedeId
        where.OR = [
          { alumno: { sedeId: activeSedeId } },
          { reportante: { sedeId: activeSedeId } }
        ]
      } else if (usuario.rol === 'jefe_soporte') {
        where.OR = [
          { alumno: { sedeId: parsedSedeId, sede: { region: usuario.region } } },
          { reportante: { sedeId: parsedSedeId, sede: { region: usuario.region } } }
        ]
      } else {
        where.OR = [
          { alumno: { sedeId: parsedSedeId } },
          { reportante: { sedeId: parsedSedeId } }
        ]
      }
    } else {
      if (usuario.rol === 'soporte' && usuario.sedeId) {
        where.OR = [
          { alumno: { sedeId: usuario.sedeId } },
          { reportante: { sedeId: usuario.sedeId } }
        ]
      } else if (usuario.rol === 'jefe_soporte' && usuario.region) {
        where.OR = [
          { alumno: { sede: { region: usuario.region } } },
          { reportante: { sede: { region: usuario.region } } }
        ]
      }
    }

    const tickets = await prisma.ticket.findMany({
      where, take: 200,
      include: { reportante: { select: { nombre: true, rol: true } }, alumno: { select: { id: true, nombre: true, fechaNacimiento: true, curso: { select: { grado: true, seccion: true } } } }, tipoIncidencia: true },
      orderBy: [{ prioridad: 'desc' }, { creadoEn: 'desc' }]
    })
    res.json(tickets)
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }) }
})

app.post('/api/tickets', verificarToken, async (req, res) => {
  const { plataforma, tipoProblema, descripcion, alumnoId, prioridad, tipoIncidenciaId } = req.body
  try {
    let alumnoIdFinal = alumnoId ? parseInt(alumnoId) : null
    if (!alumnoIdFinal && ['padre', 'estudiante'].includes(req.usuario.rol)) {
      alumnoIdFinal = await inferirAlumnoParaUsuario(req.usuario)
    }

    const requiresAlumno = !['docente', 'admin', 'soporte', 'estudiante'].includes(req.usuario.rol)
    if (!plataforma || !tipoProblema || !descripcion || (requiresAlumno && !alumnoIdFinal)) {
      return res.status(400).json({ error: 'Todos los campos obligatorios deben estar completos' })
    }
    const total = await prisma.ticket.count()
    const ticket = await prisma.ticket.create({
      data: { 
        numero: 'TK-' + String(total + 1).padStart(4, '0'), 
        plataforma, 
        tipoProblema, 
        descripcion, 
        alumnoId: alumnoIdFinal, 
        prioridad: prioridad || 'Normal', 
        reportanteId: req.usuario.id, 
        tipoIncidenciaId: tipoIncidenciaId ? parseInt(tipoIncidenciaId) : null 
      },
      include: { reportante: { select: { nombre: true, rol: true } }, alumno: { select: { id: true, nombre: true, fechaNacimiento: true, sede: { select: { id: true, nombre: true, region: true } }, curso: { select: { grado: true, seccion: true } } } }, tipoIncidencia: true }
    })
    res.status(201).json({ mensaje: 'Ticket creado', ticket })
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }) }
})

app.post('/api/tickets/multiples', verificarToken, async (req, res) => {
  const { plataforma, tipoProblema, descripcion, alumnoIds, prioridad, tipoIncidenciaId } = req.body
  try {
    let idsFinales = Array.isArray(alumnoIds) ? alumnoIds.map(id => parseInt(id)).filter(Boolean) : []
    if (!idsFinales.length && ['padre', 'estudiante'].includes(req.usuario.rol)) {
      const inferido = await inferirAlumnoParaUsuario(req.usuario)
      if (inferido) idsFinales = [inferido]
    }

    const total = await prisma.ticket.count()
    const tickets = []
    for (let i = 0; i < idsFinales.length; i++) {
      tickets.push(await prisma.ticket.create({
        data: { numero: 'TK-' + String(total + i + 1).padStart(4, '0'), plataforma, tipoProblema, descripcion, alumnoId: idsFinales[i], prioridad: prioridad || 'Normal', reportanteId: req.usuario.id, tipoIncidenciaId: tipoIncidenciaId ? parseInt(tipoIncidenciaId) : null },
        include: { alumno: { select: { id: true, nombre: true, fechaNacimiento: true, sede: { select: { id: true, nombre: true, region: true } }, curso: { select: { grado: true, seccion: true } } } } }
      }))
    }
    res.status(201).json({ mensaje: tickets.length + ' ticket(s) creado(s)', tickets })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.patch('/api/tickets/:id', verificarToken, verificarRol('soporte', 'jefe_soporte', 'admin'), async (req, res) => {
  const { estado, comentario, referencia, solucion } = req.body
  const usuario = req.usuario
  try {
    const actual = await prisma.ticket.findUnique({ where: { id: parseInt(req.params.id) }, include: { alumno: true, reportante: true } })
    if (!actual) return res.status(404).json({ error: 'Ticket no encontrado' })

    const ticketSedeId = actual.alumno?.sedeId || actual.reportante?.sedeId

    if (usuario.rol === 'soporte' && ticketSedeId && ticketSedeId !== usuario.sedeId) {
      return res.status(403).json({ error: 'Solo puedes actualizar tickets de tu sede' })
    }

    if (usuario.rol === 'jefe_soporte' && ticketSedeId) {
      const sede = await prisma.sede.findUnique({ where: { id: ticketSedeId } })
      if (!sede || sede.region !== usuario.region) {
        return res.status(403).json({ error: 'Solo puedes actualizar tickets de tu region' })
      }
    }

    const updated = await prisma.ticket.update({ where: { id: parseInt(req.params.id) }, data: { estado: estado || actual.estado, referencia: referencia !== undefined ? referencia : actual.referencia, solucion: solucion !== undefined ? solucion : actual.solucion } })
    await prisma.historial.create({ data: { ticketId: parseInt(req.params.id), estadoAntes: actual.estado, estadoDespues: estado || actual.estado, comentario: comentario || null } })
    res.json({ mensaje: 'Ticket actualizado', ticket: updated })
  } catch (e) { console.error(e); res.status(500).json({ error: 'Error' }) }
})

app.get('/api/tickets/metricas', verificarToken, async (req, res) => {
  const usuario = req.usuario
  let filterWhere = {}
  if (usuario.rol === 'soporte' && usuario.sedeId) {
    filterWhere.OR = [
      { alumno: { sedeId: usuario.sedeId } },
      { reportante: { sedeId: usuario.sedeId } }
    ]
  } else if (usuario.rol === 'jefe_soporte' && usuario.region) {
    filterWhere.OR = [
      { alumno: { sede: { region: usuario.region } } },
      { reportante: { sede: { region: usuario.region } } }
    ]
  } else if (!['admin', 'jefe_soporte', 'soporte'].includes(usuario.rol)) {
    filterWhere.reportanteId = usuario.id
  }

  try {
    const [porEstado, porPlataforma, total, enAlerta] = await Promise.all([
      prisma.ticket.groupBy({ where: filterWhere, by: ['estado'], _count: { estado: true } }),
      prisma.ticket.groupBy({ where: filterWhere, by: ['plataforma'], _count: { plataforma: true } }),
      prisma.ticket.count({ where: filterWhere }),
      prisma.ticket.count({ where: { ...filterWhere, estado: { notIn: ['Cerrado', 'Resuelto'] }, actualizadoEn: { lte: new Date(Date.now() - 48 * 60 * 60 * 1000) } } })
    ])
    res.json({ total, enAlerta, porEstado, porPlataforma })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/tickets/:id/historial', verificarToken, async (req, res) => {
  try {
    const h = await prisma.historial.findMany({ where: { ticketId: parseInt(req.params.id) }, orderBy: { creadoEn: 'desc' } })
    res.json(h)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== USUARIOS (admin/soporte) ======
app.get('/api/usuarios', verificarToken, verificarRol('admin', 'soporte', 'jefe_soporte'), async (req, res) => {
  try {
    const where = {}
    if (req.query.rol) where.rol = req.query.rol
    if (req.query.activo === 'true') where.activo = true
    const u = await prisma.usuario.findMany({ where, select: { id: true, nombre: true, correo: true, preguntaSeguridad: true, respuestaSeguridad: true, rol: true, grado: true, seccion: true, cursoId: true, sedeId: true, region: true, activo: true, creadoEn: true, intentosFallidos: true, bloqueadoHasta: true }, orderBy: { creadoEn: 'desc' } })
    res.json(u)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/usuarios', verificarToken, verificarRol('admin', 'soporte', 'jefe_soporte'), async (req, res) => {
  const { nombre, correo, password, preguntaSeguridad, respuestaSeguridad, rol, grado, seccion, cursoId, sedeId, region } = req.body
  try {
    const hash = await bcrypt.hash(password, 10)
    const u = await prisma.usuario.create({ data: { nombre, correo, password: hash, preguntaSeguridad, respuestaSeguridad, rol, grado, seccion, cursoId: cursoId ? parseInt(cursoId) : null, sedeId: sedeId ? parseInt(sedeId) : null, region: region || null }, select: { id: true, nombre: true, correo: true, preguntaSeguridad: true, respuestaSeguridad: true, rol: true, grado: true, seccion: true, cursoId: true, sedeId: true, region: true, activo: true } })
    res.status(201).json({ mensaje: 'Usuario creado', usuario: u })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.patch('/api/usuarios/:id', verificarToken, verificarRol('admin', 'soporte', 'jefe_soporte'), async (req, res) => {
  const { nombre, correo, password, preguntaSeguridad, respuestaSeguridad, rol, grado, seccion, cursoId, sedeId, region, activo } = req.body
  try {
    const data = {}
    if (nombre !== undefined) data.nombre = nombre
    if (correo !== undefined) data.correo = correo
    if (password) data.password = await bcrypt.hash(password, 10)
    if (preguntaSeguridad !== undefined) data.preguntaSeguridad = preguntaSeguridad
    if (respuestaSeguridad !== undefined) data.respuestaSeguridad = respuestaSeguridad
    if (rol !== undefined) data.rol = rol
    if (grado !== undefined) data.grado = grado
    if (seccion !== undefined) data.seccion = seccion
    if (cursoId !== undefined) data.cursoId = cursoId ? parseInt(cursoId) : null
    if (sedeId !== undefined) data.sedeId = sedeId ? parseInt(sedeId) : null
    if (region !== undefined) data.region = region || null
    if (activo !== undefined) data.activo = activo
    const u = await prisma.usuario.update({ where: { id: parseInt(req.params.id) }, data, select: { id: true, nombre: true, correo: true, preguntaSeguridad: true, respuestaSeguridad: true, rol: true, grado: true, seccion: true, cursoId: true, sedeId: true, region: true, activo: true } })
    res.json({ mensaje: 'Usuario actualizado', usuario: u })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/usuarios/:id/desbloquear', verificarToken, verificarRol('admin', 'soporte', 'jefe_soporte'), async (req, res) => {
  try {
    const u = await prisma.usuario.update({ where: { id: parseInt(req.params.id) }, data: { intentosFallidos: 0, bloqueadoHasta: null }, select: { id: true, nombre: true, correo: true, rol: true, activo: true } })
    res.json({ mensaje: 'Usuario desbloqueado', usuario: u })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== SEDES ======
app.get('/api/sedes', verificarToken, async (req, res) => {
  try {
    const sedes = await prisma.sede.findMany({ orderBy: { nombre: 'asc' } })
    res.json(sedes)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== CHATS ======
app.get('/api/chats/usuarios', verificarToken, async (req, res) => {
  try {
    let where = { activo: true, id: { not: req.usuario.id } }
    if (['padre', 'docente', 'estudiante'].includes(req.usuario.rol)) {
      where.rol = { in: ['soporte', 'jefe_soporte', 'admin'] }
      if (req.usuario.sedeId) {
        where.OR = [
          { sedeId: req.usuario.sedeId },
          { rol: 'admin' }
        ]
      }
    } else if (req.usuario.rol === 'directivo' && req.usuario.sedeId) {
      where.OR = [
        { sedeId: req.usuario.sedeId },
        { rol: 'admin' }
      ]
    } else if (req.usuario.rol === 'soporte' && req.usuario.sedeId) {
      where.OR = [
        { sedeId: req.usuario.sedeId },
        { rol: 'admin' }
      ]
    } else if (req.usuario.rol === 'jefe_soporte' && req.usuario.region) {
      where.OR = [
        { region: req.usuario.region },
        { rol: 'admin' }
      ]
    }
    const users = await prisma.usuario.findMany({
      where,
      select: { id: true, nombre: true, correo: true, rol: true, sedeId: true, region: true },
      orderBy: { nombre: 'asc' }
    })
    res.json(users)
  } catch (e) { res.status(500).json({ error: 'Error al obtener usuarios de chat' }) }
})

app.get('/api/chats/privado/:usuarioId', verificarToken, async (req, res) => {
  const otherId = parseInt(req.params.usuarioId)
  try {
    const mensajes = await prisma.mensajeChat.findMany({
      where: {
        OR: [
          { emisorId: req.usuario.id, receptorId: otherId },
          { emisorId: otherId, receptorId: req.usuario.id }
        ]
      },
      include: {
        emisor: { select: { id: true, nombre: true, rol: true } }
      },
      orderBy: { creadoEn: 'asc' }
    })
    res.json(mensajes)
  } catch (e) { res.status(500).json({ error: 'Error al obtener conversación' }) }
})

app.post('/api/chats/privado/:usuarioId', verificarToken, async (req, res) => {
  const otherId = parseInt(req.params.usuarioId)
  const { contenido } = req.body
  if (!contenido) return res.status(400).json({ error: 'Mensaje vacío' })
  try {
    const msg = await prisma.mensajeChat.create({
      data: { contenido, emisorId: req.usuario.id, receptorId: otherId },
      include: { emisor: { select: { id: true, nombre: true, rol: true } } }
    })
    await prisma.auditoria.create({
      data: { usuarioId: req.usuario.id, accion: 'CHAT_ENVIAR_PRIVADO', detalle: `Mensaje privado enviado al usuario ID ${otherId}` }
    })
    res.status(201).json(msg)
  } catch (e) { res.status(500).json({ error: 'Error al enviar mensaje' }) }
})

app.get('/api/chats/ticket/:ticketId', verificarToken, async (req, res) => {
  const tId = parseInt(req.params.ticketId)
  try {
    const mensajes = await prisma.mensajeChat.findMany({
      where: { ticketId: tId },
      include: {
        emisor: { select: { id: true, nombre: true, rol: true } }
      },
      orderBy: { creadoEn: 'asc' }
    })
    res.json(mensajes)
  } catch (e) { res.status(500).json({ error: 'Error al obtener chat' }) }
})

app.post('/api/chats/ticket/:ticketId', verificarToken, async (req, res) => {
  const tId = parseInt(req.params.ticketId)
  const { contenido } = req.body
  if (!contenido) return res.status(400).json({ error: 'Mensaje vacío' })
  try {
    const msg = await prisma.mensajeChat.create({
      data: { contenido, emisorId: req.usuario.id, ticketId: tId },
      include: { emisor: { select: { id: true, nombre: true, rol: true } } }
    })
    await prisma.auditoria.create({
      data: { usuarioId: req.usuario.id, accion: 'CHAT_ENVIAR_TICKET', detalle: `Mensaje en ticket ID ${tId}` }
    })
    res.status(201).json(msg)
  } catch (e) { res.status(500).json({ error: 'Error al enviar mensaje' }) }
})


// ====== ALUMNOS ======
app.get('/api/alumnos', verificarToken, async (req, res) => {
  try {
    let where = { activo: true }
    if (req.usuario.rol === 'padre') where.padres = { some: { padreId: req.usuario.id } }
    if (req.usuario.rol === 'estudiante') {
      where.OR = [
        { nombre: { equals: req.usuario.nombre, mode: 'insensitive' } },
        ...(req.usuario.grado && req.usuario.seccion ? [{ curso: { grado: req.usuario.grado, seccion: req.usuario.seccion } }] : [])
      ]
    }
    if (req.usuario.rol === 'docente') {
      const d = await prisma.usuario.findUnique({ where: { id: req.usuario.id } })
      if (d?.cursoId) where.cursoId = d.cursoId
    }
    const a = await prisma.alumno.findMany({ where, include: { sede: { select: { id: true, nombre: true, region: true } }, curso: { select: { grado: true, seccion: true } }, padres: { include: { padre: { select: { id: true, nombre: true, correo: true } } } } }, orderBy: { nombre: 'asc' } })
    res.json(a)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/alumnos/buscar', verificarToken, async (req, res) => {
  const q = req.query.q
  if (!q || q.length < 2) return res.status(400).json({ error: 'Minimo 2 caracteres' })
  try {
    const a = await prisma.alumno.findMany({ where: { activo: true, nombre: { contains: q, mode: 'insensitive' } }, include: { sede: { select: { id: true, nombre: true, region: true } }, curso: { select: { grado: true, seccion: true } }, _count: { select: { tickets: true } } }, orderBy: { nombre: 'asc' }, take: 20 })
    res.json(a)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/alumnos/cursos', verificarToken, async (req, res) => {
  try {
    const c = await prisma.curso.findMany({ where: { activo: true }, include: { _count: { select: { alumnos: true } } }, orderBy: [{ grado: 'asc' }, { seccion: 'asc' }] })
    res.json(c)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/alumnos/:id/historial', verificarToken, async (req, res) => {
  try {
    const alumno = await prisma.alumno.findUnique({ where: { id: parseInt(req.params.id) }, include: { curso: { select: { grado: true, seccion: true } } } })
    if (!alumno) return res.status(404).json({ error: 'Alumno no encontrado' })
    const t = await prisma.ticket.findMany({ where: { alumnoId: parseInt(req.params.id) }, include: { reportante: { select: { nombre: true, rol: true } }, historial: { orderBy: { creadoEn: 'desc' } } }, orderBy: { creadoEn: 'desc' } })
    res.json({ alumno, tickets: t })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== RESET (solicitudes de restablecimiento) ======
app.post('/api/reset/solicitar', async (req, res) => {
  const { correo } = req.body
  try {
    const u = await prisma.usuario.findUnique({ where: { correo }, select: { id: true, rol: true, activo: true } })
    if (!u || !u.activo) return res.status(400).json({ error: 'Usuario no encontrado' })
    const pendiente = await prisma.solicitudReset.findFirst({ where: { solicitanteId: u.id, estado: 'pendiente' } })
    if (pendiente) return res.status(400).json({ error: 'Ya tienes una solicitud pendiente' })
    await prisma.solicitudReset.create({ data: { solicitanteId: u.id } })
    res.json({ mensaje: 'Solicitud enviada' })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/reset/pendientes', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const s = await prisma.solicitudReset.findMany({ where: { estado: 'pendiente' }, include: { solicitante: { select: { id: true, nombre: true, correo: true, rol: true } } }, orderBy: { creadoEn: 'desc' } })
    res.json(s)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/reset/contar', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const total = await prisma.solicitudReset.count({ where: { estado: 'pendiente' } })
    res.json({ total })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/reset/:id/resolver', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const s = await prisma.solicitudReset.findUnique({ where: { id: parseInt(req.params.id) }, include: { solicitante: true } })
    if (!s || s.estado !== 'pendiente') return res.status(400).json({ error: 'Solicitud no encontrada' })
    const np = 'Temp' + Math.random().toString(36).slice(2, 8) + '2026!'
    await prisma.$transaction([
      prisma.usuario.update({ where: { id: s.solicitanteId }, data: { password: await bcrypt.hash(np, 10), intentosFallidos: 0, bloqueadoHasta: null } }),
      prisma.solicitudReset.update({ where: { id: parseInt(req.params.id) }, data: { estado: 'completado', completadoEn: new Date(), completadoPorId: req.usuario.id, nuevaPassword: np } })
    ])
    res.json({ mensaje: 'Contrasena restablecida', usuario: s.solicitante.nombre, correo: s.solicitante.correo, nuevaPassword: np })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== PERMISOS ======
app.get('/api/permisos', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const p = await prisma.permiso.findMany({ orderBy: [{ rol: 'asc' }, { accion: 'asc' }] })
    res.json(p)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.patch('/api/permisos/:id', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const p = await prisma.permiso.update({ where: { id: parseInt(req.params.id) }, data: { activo: req.body.activo } })
    res.json(p)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/permisos/inicializar', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    await prisma.permiso.deleteMany()
    const roles = ['admin', 'soporte', 'directivo', 'docente', 'padre', 'estudiante']
    const acciones = ['crear_tickets', 'ver_mis_tickets', 'gestionar_tickets', 'ver_dashboard', 'gestionar_usuarios', 'ver_historial', 'prioridad_alta']
    const def = {
      admin: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: true, ver_dashboard: true, gestionar_usuarios: true, ver_historial: true, prioridad_alta: true },
      soporte: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: true, ver_dashboard: true, gestionar_usuarios: true, ver_historial: true, prioridad_alta: true },
      directivo: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: false, ver_dashboard: true, gestionar_usuarios: false, ver_historial: false, prioridad_alta: true },
      docente: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: false, ver_dashboard: false, gestionar_usuarios: false, ver_historial: false, prioridad_alta: false },
      padre: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: false, ver_dashboard: false, gestionar_usuarios: false, ver_historial: false, prioridad_alta: false },
      estudiante: { crear_tickets: true, ver_mis_tickets: true, gestionar_tickets: false, ver_dashboard: false, gestionar_usuarios: false, ver_historial: false, prioridad_alta: false },
    }
    for (const r of roles) for (const a of acciones) await prisma.permiso.create({ data: { rol: r, accion: a, activo: def[r][a] } })
    const p = await prisma.permiso.findMany({ orderBy: [{ rol: 'asc' }, { accion: 'asc' }] })
    res.json({ mensaje: 'Permisos inicializados', cantidad: p.length, permisos: p })
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// ====== TIPOS DE INCIDENCIA ======
app.get('/api/tipos', async (req, res) => {
  try {
    const t = await prisma.tipoIncidencia.findMany({ orderBy: [{ prioridad: 'asc' }, { nombre: 'asc' }] })
    res.json(t)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.post('/api/tipos', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const t = await prisma.tipoIncidencia.create({ data: { nombre: req.body.nombre, categoria: req.body.categoria, prioridad: req.body.prioridad } })
    res.status(201).json(t)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.patch('/api/tipos/:id', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const data = {}
    if (req.body.nombre !== undefined) data.nombre = req.body.nombre
    if (req.body.categoria !== undefined) data.categoria = req.body.categoria
    if (req.body.prioridad !== undefined) data.prioridad = req.body.prioridad
    if (req.body.activo !== undefined) data.activo = req.body.activo
    if (req.body.recurrente !== undefined) data.recurrente = req.body.recurrente
    const t = await prisma.tipoIncidencia.update({ where: { id: parseInt(req.params.id) }, data })
    res.json(t)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

app.get('/api/tipos/recurrencia', verificarToken, verificarRol('admin', 'soporte'), async (req, res) => {
  try {
    const resultados = await prisma.ticket.groupBy({ by: ['tipoIncidenciaId'], _count: { id: true }, having: { id: { _count: { gte: 3 } } } })
    const ids = resultados.filter(r => r.tipoIncidenciaId).map(r => r.tipoIncidenciaId)
    const rec = await prisma.tipoIncidencia.findMany({ where: { id: { in: ids }, recurrente: false }, include: { _count: { select: { tickets: true } } } })
    res.json(rec)
  } catch (e) { res.status(500).json({ error: 'Error' }) }
})

// Health check
app.get('/api', (req, res) => {
  res.json({ mensaje: 'EduDesk API funcionando correctamente' })
})

module.exports = app
