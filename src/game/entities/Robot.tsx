import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import { readMoveAxes, useGameStore } from '../../store/useGameStore'
import { moveBasis } from '../cameraRig'
import { level1 } from '../levels/level1'
import { robotBodyRef } from '../robotBody'
import { ToonMesh } from './ToonMesh'

const SPEED = 7.2
const JUMP_VELOCITY = 11
const CAPSULE_HALF = 0.32
const CAPSULE_RADIUS = 0.4
const FEET = CAPSULE_HALF + CAPSULE_RADIUS
const GROUND_REACH = FEET + 0.16

export function Robot() {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const wheelL = useRef<Group>(null)
  const wheelR = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const facing = useRef(0)
  const wasJumpHeld = useRef<boolean | null>(null)
  const fell = useRef(false)
  const { world, rapier } = useRapier()
  const ray = useRef(new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }))

  useFrame((_, dt) => {
    try {
    const rigidBody = body.current
    if (!rigidBody) return

    const frame = Math.min(dt, 0.05)
    const state = useGameStore.getState()
    const translation = rigidBody.translation()

    if (translation.y < level1.fallY && !fell.current) {
      fell.current = true
      state.restart()
      return
    }

    const groundRay = ray.current
    groundRay.origin.x = translation.x
    groundRay.origin.y = translation.y
    groundRay.origin.z = translation.z
    const hit = world.castRay(
      groundRay,
      4,
      true,
      undefined,
      undefined,
      undefined,
      rigidBody,
    )
    const grounded = !!hit && hit.timeOfImpact <= GROUND_REACH
    const groundBody = hit?.collider.parent() ?? null
    const platformVelocity =
      grounded && groundBody?.isKinematic()
        ? groundBody.linvel()
        : { x: 0, y: 0, z: 0 }

    const playing = state.status === 'playing'
    const axes = playing ? readMoveAxes() : { x: 0, y: 0 }
    const wishX =
      (axes.y * moveBasis.forwardX + axes.x * moveBasis.rightX) * SPEED
    const wishZ =
      (axes.y * moveBasis.forwardZ + axes.x * moveBasis.rightZ) * SPEED

    const jumpHeld = state.jumpTouch || state.jumpKey
    if (wasJumpHeld.current === null) wasJumpHeld.current = jumpHeld
    const jumpPressed = playing && jumpHeld && !wasJumpHeld.current
    wasJumpHeld.current = jumpHeld

    const velocity = rigidBody.linvel()
    const nextY = jumpPressed && grounded ? JUMP_VELOCITY : velocity.y
    if (grounded || wishX !== 0 || wishZ !== 0 || !playing) {
      rigidBody.setLinvel(
        {
          x: wishX + (grounded ? platformVelocity.x : 0),
          y: nextY,
          z: wishZ + (grounded ? platformVelocity.z : 0),
        },
        true,
      )
    }
    rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true)

    const speed = Math.hypot(wishX, wishZ)
    if (speed > 0.4) {
      const target = Math.atan2(-wishZ, wishX)
      const delta = Math.atan2(
        Math.sin(target - facing.current),
        Math.cos(target - facing.current),
      )
      facing.current += delta * (1 - Math.exp(-10 * frame))
    }
    if (visual.current) visual.current.rotation.y = facing.current

    const spin = velocity.x * frame * 3.2
    if (wheelL.current) wheelL.current.rotation.y += spin
    if (wheelR.current) wheelR.current.rotation.y += spin

    const blob = shadow.current
    if (blob) {
      if (hit) {
        const height = Math.max(0, hit.timeOfImpact - FEET)
        blob.visible = true
        blob.position.set(
          translation.x,
          translation.y - hit.timeOfImpact + 0.04,
          translation.z,
        )
        const scale = Math.max(0.35, 1 - height * 0.18)
        blob.scale.setScalar(scale)
      } else {
        blob.visible = false
      }
    }
    } catch (error) {
      console.error(error)
    }
  })

  return (
    <>
      <RigidBody
        ref={(node) => {
          body.current = node
          robotBodyRef.current = node
        }}
        position={level1.spawn}
        colliders={false}
        lockRotations
        ccd
        canSleep={false}
        friction={1}
        restitution={0}
        linearDamping={0.05}
        userData={{ type: 'player' }}
      >
        <CapsuleCollider args={[CAPSULE_HALF, CAPSULE_RADIUS]} />
        <group ref={visual}>
          <ToonMesh position={[0, -0.02, 0]} scale={[1.05, 0.92, 0.9]} color="#3d8bff">
            <sphereGeometry args={[0.42, 16, 12]} />
          </ToonMesh>
          <ToonMesh position={[0.16, -0.06, 0]} scale={[0.55, 0.62, 0.62]} color="#d7f1ff">
            <sphereGeometry args={[0.38, 12, 10]} />
          </ToonMesh>
          <ToonMesh position={[0.08, 0.4, 0]} color="#5aa2ff">
            <sphereGeometry args={[0.28, 14, 12]} />
          </ToonMesh>
          <ToonMesh
            position={[0.28, 0.46, 0.11]}
            color="#fff6c2"
            emissive="#ffe56a"
            emissiveIntensity={0.85}
          >
            <sphereGeometry args={[0.075, 10, 8]} />
          </ToonMesh>
          <ToonMesh
            position={[0.28, 0.46, -0.11]}
            color="#fff6c2"
            emissive="#ffe56a"
            emissiveIntensity={0.85}
          >
            <sphereGeometry args={[0.075, 10, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.34, 0.45, 0.11]} color="#1b2433">
            <sphereGeometry args={[0.032, 8, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.34, 0.45, -0.11]} color="#1b2433">
            <sphereGeometry args={[0.032, 8, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.02, 0.72, 0]} color="#f4f7fb">
            <cylinderGeometry args={[0.025, 0.025, 0.26, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.02, 0.9, 0]} color="#ff5a7a">
            <sphereGeometry args={[0.07, 10, 8]} />
          </ToonMesh>
          <ToonMesh position={[-0.28, 0.08, 0]} color="#2f6fe0">
            <boxGeometry args={[0.22, 0.28, 0.32]} />
          </ToonMesh>
          <group position={[0, -0.46, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
            <group ref={wheelL}>
              <ToonMesh color="#2a3142">
                <cylinderGeometry args={[0.24, 0.24, 0.18, 12]} />
              </ToonMesh>
              <ToonMesh color="#ffd166">
                <cylinderGeometry args={[0.1, 0.1, 0.2, 8]} />
              </ToonMesh>
            </group>
          </group>
          <group position={[0, -0.46, -0.36]} rotation={[Math.PI / 2, 0, 0]}>
            <group ref={wheelR}>
              <ToonMesh color="#2a3142">
                <cylinderGeometry args={[0.24, 0.24, 0.18, 12]} />
              </ToonMesh>
              <ToonMesh color="#ffd166">
                <cylinderGeometry args={[0.1, 0.1, 0.2, 8]} />
              </ToonMesh>
            </group>
          </group>
        </group>
      </RigidBody>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[0.62, 20]} />
        <meshBasicMaterial
          color="#1a2030"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
    </>
  )
}
