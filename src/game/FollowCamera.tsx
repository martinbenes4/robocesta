import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import { cameraOffset } from './cameraRig'
import { robotBodyRef } from './robotBody'

export function FollowCamera() {
  const camera = useThree((state) => state.camera)
  const desired = useRef(new Vector3())
  const look = useRef(new Vector3())

  useFrame((_, dt) => {
    const rigidBody = robotBodyRef.current
    if (!rigidBody) return
    const translation = rigidBody.translation()
    desired.current.set(
      translation.x + cameraOffset.x,
      translation.y + cameraOffset.y,
      translation.z + cameraOffset.z,
    )
    const blend = 1 - Math.exp(-3.4 * Math.min(dt, 0.05))
    camera.position.lerp(desired.current, blend)
    look.current.set(translation.x, translation.y + 0.7, translation.z)
    camera.lookAt(look.current)
  }, -1)

  return null
}
