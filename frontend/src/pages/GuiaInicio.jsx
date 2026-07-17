import { Navigate } from 'react-router-dom'

// Esta página fue fusionada con BaseConocimiento para eliminar redundancia.
export default function GuiaInicio() {
  return <Navigate to="/base-conocimiento" replace />
}
