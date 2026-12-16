// Contenedor de la maqueta 3D: la carga bajo demanda y, si el navegador no tiene WebGL
// (o la escena falla), deja un aviso; la lista de pistas de al lado sigue sirviendo para reservar.
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { Spinner } from '../components/Feedback'
import type { ClubSceneProps } from './ClubScene'

export type { SceneCourt } from './ClubScene'

const ClubScene = lazy(() => import('./ClubScene'))

let webgl: boolean | undefined
function hasWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const canvas = document.createElement('canvas')
      webgl = Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') ?? canvas.getContext('webgl')))
    } catch {
      webgl = false
    }
  }
  return webgl
}

function NoScene() {
  return (
    <div className="state club-no-3d" role="note">
      <p className="state-title">Tu navegador no puede mostrar el club en 3D</p>
      <p className="muted">Elige la pista en la lista para ver sus horas y reservar.</p>
    </div>
  )
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <NoScene /> : this.props.children
  }
}

export function Club3D(props: ClubSceneProps) {
  if (!hasWebGL()) return <NoScene />
  return (
    <SceneBoundary>
      <Suspense fallback={<Spinner label="Construyendo el club en 3D" />}>
        <ClubScene {...props} />
      </Suspense>
    </SceneBoundary>
  )
}
