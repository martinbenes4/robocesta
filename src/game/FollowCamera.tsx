import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { cameraOffset } from './cameraRig'
import { level1 } from './levels/level1'
import { robotBodyRef } from './robotBody'

const spawn = new Vector3(level1.spawn[0], level1.spawn[1], level1.spawn[2])

export function FollowCamera() {
  const camera = useThree((state) => state.camera)
  const desired = useRef(new Vector3())
  const look = useRef(new Vector3())

  useLayoutEffect(() => {
    camera.position.set(
      spawn.x + cameraOffset.x,
      spawn.y + cameraOffset.y,
      spawn.z + cameraOffset.z,
    )
    camera.lookAt(spawn.x, spawn.y + 0.7, spawn.z)
    camera.updateProjectionMatrix()
  }, [camera])

  useFrame((_, dt) => {
    try {
      const rigidBody = robotBodyRef.current
      let x = spawn.x
      let y = spawn.y
      let z = spawn.z
      if (rigidBody) {
        const translation = rigidBody.translation()
        x = translation.x
        y = translation.y
        z = translation.z
      }
      desired.current.set(x + cameraOffset.x, y + cameraOffset.y, z + cameraOffset.z)
      const blend = 1 - Math.exp(-3.4 * Math.min(dt, 0.05))
      camera.position.lerp(desired.current, blend)
      look.current.set(x, y + 0.7, z)
      camera.lookAt(look.current)
    } catch (error) {
      if (import.meta.env.DEV) console.error(error)
    }
  }, -1)

  return null
}
