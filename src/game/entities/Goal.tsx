import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { useGameStore } from '../../store/useGameStore'
import type { Vec3 } from '../levels/types'
import { ToonMesh } from './ToonMesh'

function isPlayer(userData: unknown) {
  return (
    typeof userData === 'object' &&
    userData !== null &&
    'type' in userData &&
    (userData as { type?: string }).type === 'player'
  )
}

export function Goal({ position }: { position: Vec3 }) {
  const pending = useRef(false)
  const won = useGameStore((state) => state.status === 'won')

  useFrame(() => {
    if (!pending.current) return
    pending.current = false
    useGameStore.getState().reachGoal()
  }, -1)

  return (
    <group position={position}>
      <RigidBody
        type="fixed"
        sensor
        colliders={false}
        onIntersectionEnter={({ other }) => {
          if (isPlayer(other.rigidBody?.userData)) pending.current = true
        }}
      >
        <CuboidCollider args={[0.85, 1.15, 0.7]} position={[0, 1.15, 0]} />
      </RigidBody>
      <ToonMesh position={[-0.62, 1.15, 0]} color="#f7f4ee">
        <cylinderGeometry args={[0.08, 0.1, 2.3, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.62, 1.15, 0]} color="#f7f4ee">
        <cylinderGeometry args={[0.08, 0.1, 2.3, 8]} />
      </ToonMesh>
      <ToonMesh position={[0, 2.25, 0]} color="#f7f4ee">
        <boxGeometry args={[1.4, 0.16, 0.16]} />
      </ToonMesh>
      <ToonMesh position={[0.22, 1.85, 0]} color={won ? '#7dffa3' : '#ff4d6a'}>
        <boxGeometry args={[0.72, 0.46, 0.06]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.08, 0]} color="#ffe08a">
        <cylinderGeometry args={[0.42, 0.5, 0.16, 10]} />
      </ToonMesh>
    </group>
  )
}
