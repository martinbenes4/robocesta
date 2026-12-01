import { BallCollider, RigidBody } from '@react-three/rapier'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Group } from 'three'
import { useGameStore } from '../../store/useGameStore'
import type { PickupData } from '../levels/types'
import { ToonMesh } from './ToonMesh'

function createStarGeometry() {
  const shape = new THREE.Shape()
  const spikes = 5
  const outer = 0.36
  const inner = 0.15
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: false,
    steps: 1,
  })
  geometry.center()
  return geometry
}

const starGeometry = createStarGeometry()

function isPlayer(userData: unknown) {
  return (
    typeof userData === 'object' &&
    userData !== null &&
    'type' in userData &&
    (userData as { type?: string }).type === 'player'
  )
}

export function Star({ id, position }: PickupData) {
  const taken = useGameStore((state) => Boolean(state.collected[id]))
  const mesh = useRef<Group>(null)
  const pending = useRef(false)
  const phase = useMemo(() => position[0] * 0.35, [position])

  useFrame(({ clock }) => {
    if (pending.current) {
      pending.current = false
      useGameStore.getState().collectStar(id)
    }
    const group = mesh.current
    if (!group) return
    group.rotation.y = clock.elapsedTime * 1.5
    group.position.y = Math.sin(clock.elapsedTime * 3 + phase) * 0.12
  }, -1)

  if (taken) return null

  return (
    <RigidBody
      type="fixed"
      sensor
      colliders={false}
      position={position}
      onIntersectionEnter={({ other }) => {
        if (isPlayer(other.rigidBody?.userData)) pending.current = true
      }}
    >
      <BallCollider args={[0.62]} />
      <group ref={mesh}>
        <ToonMesh
          geometry={starGeometry}
          color="#ffe14a"
          emissive="#ffb703"
          emissiveIntensity={0.45}
        />
        <ToonMesh
          geometry={starGeometry}
          rotation={[0, Math.PI / 2, 0]}
          color="#ffe14a"
          emissive="#ffb703"
          emissiveIntensity={0.45}
        />
      </group>
    </RigidBody>
  )
}
