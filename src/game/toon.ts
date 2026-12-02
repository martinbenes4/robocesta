import * as THREE from 'three'

const pixels = new Uint8Array([
  42, 46, 58, 255, 118, 124, 138, 255, 236, 240, 246, 255,
])

export const toonGradient = new THREE.DataTexture(pixels, 3, 1)
toonGradient.magFilter = THREE.NearestFilter
toonGradient.minFilter = THREE.NearestFilter
toonGradient.colorSpace = THREE.NoColorSpace
toonGradient.needsUpdate = true

export const OUTLINE = '#1a2333'
