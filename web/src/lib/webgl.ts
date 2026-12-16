/** ¿Puede este navegador dibujar en 3D? Se comprueba una sola vez. */
let webgl: boolean | undefined

export function hasWebGL(): boolean {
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
