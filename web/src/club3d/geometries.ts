// Geometrías unitarias compartidas: cada copia las escala a su tamaño.
import * as THREE from 'three'

/** Caja de 1 × 1 × 1 m que cada copia escala a su tamaño (postes, cristales, tabiques…). */
export const unitBox = new THREE.BoxGeometry(1, 1, 1)
/** Plano de 1 × 1 m vertical (mira hacia +Z). */
export const unitPlane = new THREE.PlaneGeometry(1, 1)
