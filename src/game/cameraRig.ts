import { Vector3 } from 'three'

/** Kamera je za robotem a mírně nad ním, pohled jde podél trati (+X). */
export const cameraOffset = new Vector3(-8.6, 5.6, 0)

const forward = new Vector3(-cameraOffset.x, 0, -cameraOffset.z).normalize()
const right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize()

export const moveBasis = {
  forwardX: forward.x,
  forwardZ: forward.z,
  rightX: right.x,
  rightZ: right.z,
}
