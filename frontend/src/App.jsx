import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import PanelSoporte from './pages/PanelSoporte'
import NuevoTicket from './pages/NuevoTicket'
import MisTickets from './pages/MisTickets'
import AdminUsuarios from './pages/AdminUsuarios'
import HistorialAlumno from './pages/HistorialAlumno'
import Dashboard from './pages/Dashboard'
import GestionPermisos from './pages/GestionPermisos'
import AdminTipos from './pages/AdminTipos'
import AdminSedes from './pages/AdminSedes'
import Auditoria from './pages/Auditoria'
import ChatGeneral from './pages/ChatGeneral'
import BaseConocimiento from './pages/BaseConocimiento'
import WorkspaceSelector from './pages/WorkspaceSelector'
import GuiaInicio from './pages/GuiaInicio'

function RutaProtegida({ children }) {
  const { usuario } = useAuth()
  return usuario ? children : <Navigate to="/login" />
}

function RutaAdmin({ children }) {
  const { usuario } = useAuth()
  return usuario && (usuario.rol === 'admin' || usuario.rol === 'soporte' || usuario.rol === 'jefe_soporte') ? children : <Navigate to="/login" />
}

function RutaSoporteOAdmin({ children }) {
  const { usuario } = useAuth()
  return usuario && (usuario.rol === 'soporte' || usuario.rol === 'admin' || usuario.rol === 'jefe_soporte') ? children : <Navigate to="/login" />
}

function RutaWorkspace({ children }) {
  const { usuario } = useAuth()
  return usuario && ['admin', 'soporte', 'jefe_soporte', 'directivo'].includes(usuario.rol) ? children : <Navigate to="/login" />
}

function AppRoutes() {
  const { usuario } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/nuevo-ticket" element={<RutaProtegida><NuevoTicket /></RutaProtegida>} />
      <Route path="/mis-tickets" element={<RutaProtegida><MisTickets /></RutaProtegida>} />
      <Route path="/soporte" element={<RutaSoporteOAdmin><PanelSoporte /></RutaSoporteOAdmin>} />
      <Route path="/admin/usuarios" element={<RutaAdmin><AdminUsuarios /></RutaAdmin>} />
      <Route path="/historial-alumno" element={<RutaSoporteOAdmin><HistorialAlumno /></RutaSoporteOAdmin>} />
      <Route path="/dashboard" element={<RutaProtegida><Dashboard /></RutaProtegida>} />
      <Route path="/admin/permisos" element={<RutaAdmin><GestionPermisos /></RutaAdmin>} />
      <Route path="/admin/tipos" element={<RutaAdmin><AdminTipos /></RutaAdmin>} />
      <Route path="/admin/auditoria" element={<RutaAdmin><Auditoria /></RutaAdmin>} />
      <Route path="/admin/sedes" element={<RutaAdmin><AdminSedes /></RutaAdmin>} />
      <Route path="/chat" element={<RutaProtegida><ChatGeneral /></RutaProtegida>} />
      <Route path="/base-conocimiento" element={<RutaProtegida><BaseConocimiento /></RutaProtegida>} />
      <Route path="/workspace" element={<RutaWorkspace><WorkspaceSelector /></RutaWorkspace>} />
      <Route path="/guia-inicio" element={<RutaProtegida><GuiaInicio /></RutaProtegida>} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
