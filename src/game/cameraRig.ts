import { Vector3 } from 'three'

const CAMERA_BACK = 8.6
const CAMERA_UP = 5.6

/** Vzdálenost kamery od robota a výchozí sklon pohledu. */
export const CAMERA_RADIUS = Math.hypot(CAMERA_BACK, CAMERA_UP)
export const CAMERA_PITCH = Math.atan2(CAMERA_UP, CAMERA_BACK)
export const CAMERA_PITCH_MIN = 0.22
export const CAMERA_PITCH_MAX = 1.2

/** Kamera je za robotem. Tah prstem mění yaw a pitch. */
export const cameraOffset = new Vector3(-CAMERA_BACK, CAMERA_UP, 0)

export const moveBasis = {
  forwardX: 1,
  forwardZ: 0,
  rightX: 0,
  rightZ: 1,
}

export function applyCameraOrbit(yaw: number, pitch: number) {
  const horizontal = Math.cos(pitch) * CAMERA_RADIUS
  cameraOffset.set(-Math.cos(yaw) * horizontal, Math.sin(pitch) * CAMERA_RADIUS, -Math.sin(yaw) * horizontal)
  moveBasis.forwardX = Math.cos(yaw)
  moveBasis.forwardZ = Math.sin(yaw)
  moveBasis.rightX = -moveBasis.forwardZ
  moveBasis.rightZ = moveBasis.forwardX
}
