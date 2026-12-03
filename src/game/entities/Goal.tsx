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

export function Goal({ position, yaw = 0 }: { position: Vec3; yaw?: number }) {
  const pending = useRef(false)
  const won = useGameStore((state) => state.status === 'won')

  useFrame(() => {
    if (!pending.current) return
    pending.current = false
    useGameStore.getState().reachGoal()
  }, -1)

  return (
    <group position={position} rotation={[0, yaw, 0]}>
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
      <ToonMesh position={[-0.7, 1.2, 0]} color="#3a434e">
        <boxGeometry args={[0.16, 2.5, 0.16]} />
      </ToonMesh>
      <ToonMesh position={[0.7, 1.2, 0]} color="#3a434e">
        <boxGeometry args={[0.16, 2.5, 0.16]} />
      </ToonMesh>
      <ToonMesh position={[0, 2.4, 0]} color="#2a313b">
        <boxGeometry args={[1.7, 0.14, 0.18]} />
      </ToonMesh>
      <ToonMesh position={[0, 1.55, 0]} color="#1c222c">
        <boxGeometry args={[0.92, 0.7, 0.1]} />
      </ToonMesh>
      <ToonMesh
        position={[0, 1.55, 0.06]}
        color={won ? '#163528' : '#2a2418'}
        emissive={won ? '#3dde86' : '#ffb020'}
        emissiveIntensity={0.75}
        outline={1.6}
      >
        <boxGeometry args={[0.7, 0.46, 0.03]} />
      </ToonMesh>
      <ToonMesh position={[0, 2.15, 0.08]} color="#141820" emissive={won ? '#3dde86' : '#ff5a3c'} emissiveIntensity={0.7} outline={1.4}>
        <boxGeometry args={[0.1, 0.1, 0.06]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.06, 0]} color="#2c343f">
        <boxGeometry args={[1.5, 0.12, 1.15]} />
      </ToonMesh>
      {([-0.28, 0.28] as const).map((x) => (
        <ToonMesh key={x} position={[x, 0.13, 0.42]} color="#c9922e" outline={1.4}>
          <boxGeometry args={[0.22, 0.03, 0.16]} />
        </ToonMesh>
      ))}
    </group>
  )
}
