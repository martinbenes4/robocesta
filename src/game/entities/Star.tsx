import { BallCollider, RigidBody } from '@react-three/rapier'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useGameStore } from '../../store/useGameStore'
import type { PickupData } from '../levels/types'
import { ToonMesh } from './ToonMesh'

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
        <ToonMesh color="#d5eef4" emissive="#7ee7ff" emissiveIntensity={0.85} outline={2}>
          <octahedronGeometry args={[0.2, 0]} />
        </ToonMesh>
        <ToonMesh rotation={[Math.PI / 2, 0, 0]} color="#8b95a3" outline={1.8}>
          <torusGeometry args={[0.32, 0.028, 8, 18]} />
        </ToonMesh>
        <ToonMesh color="#c9a15a" outline={1.5}>
          <cylinderGeometry args={[0.045, 0.045, 0.52, 8]} />
        </ToonMesh>
      </group>
    </RigidBody>
  )
}
