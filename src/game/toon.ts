import * as THREE from 'three'

const pixels = new Uint8Array([
  78, 82, 96, 255, 168, 172, 186, 255, 255, 255, 255, 255,
])

export const toonGradient = new THREE.DataTexture(pixels, 3, 1)
toonGradient.magFilter = THREE.NearestFilter
toonGradient.minFilter = THREE.NearestFilter
toonGradient.colorSpace = THREE.NoColorSpace
toonGradient.needsUpdate = true

export const OUTLINE = '#1a2333'
