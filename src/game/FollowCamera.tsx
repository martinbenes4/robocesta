import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { useGameStore } from '../store/useGameStore'
import { applyCameraOrbit, cameraOffset } from './cameraRig'
import { levelAt } from './levels'
import { robotBodyRef } from './robotBody'

export function FollowCamera() {
  const camera = useThree((state) => state.camera)
  const desired = useRef(new Vector3())
  const look = useRef(new Vector3())
  const level = useGameStore((state) => state.level)
  const restartToken = useGameStore((state) => state.restartToken)
  const spawn = levelAt(level).spawn

  useLayoutEffect(() => {
    const { cameraYaw, cameraPitch } = useGameStore.getState()
    applyCameraOrbit(cameraYaw, cameraPitch)
    camera.position.set(spawn[0] + cameraOffset.x, spawn[1] + cameraOffset.y, spawn[2] + cameraOffset.z)
    camera.lookAt(spawn[0], spawn[1] + 0.7, spawn[2])
    camera.updateProjectionMatrix()
  }, [camera, restartToken, spawn])

  useFrame((_, dt) => {
    try {
      const { cameraYaw, cameraPitch } = useGameStore.getState()
      applyCameraOrbit(cameraYaw, cameraPitch)
      const rigidBody = robotBodyRef.current
      let x = spawn[0]
      let y = spawn[1]
      let z = spawn[2]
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
