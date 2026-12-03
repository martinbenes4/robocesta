import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { DROWN_FLOAT, DROWN_SINK, SURFACE_Y, drown } from '../drown'
import { ToonMesh } from './ToonMesh'

const SHARKS = [
  { x: -6.5, z: -4.2 },
  { x: 7.2, z: 3.6 },
  { x: -1.4, z: 6.4 },
]

const BUBBLES = [
  { delay: 0, drift: 0.12, rise: 1.15 },
  { delay: 0.12, drift: -0.16, rise: 1.28 },
  { delay: 0.22, drift: 0.2, rise: 1.05 },
  { delay: 0.34, drift: -0.08, rise: 1.22 },
  { delay: 0.46, drift: 0.18, rise: 1.1 },
]

export function Predators() {
  const sharks = useRef<Array<Group | null>>([])
  const bubbles = useRef<Array<Group | null>>([])
  const origins = useRef(SHARKS.map((shark) => ({ x: shark.x, z: shark.z })))
  const latched = useRef(false)

  useFrame(({ clock }) => {
    if (drown.active && !latched.current) {
      latched.current = true
      origins.current = SHARKS.map((shark) => ({
        x: drown.x + shark.x,
        z: drown.z + shark.z,
      }))
    }
    if (!drown.active) latched.current = false

    const age = drown.age
    const rush = Math.min(1, age / 1.15)
    sharks.current.forEach((shark, index) => {
      if (!shark) return
      shark.visible = drown.active
      if (!drown.active) return
      const origin = origins.current[index]
      const orbit = age * 1.7 + index * 2.1
      const radius = 2.6 * (1 - rush) + 0.95
      const aimX = drown.x + Math.cos(orbit) * radius
      const aimZ = drown.z + Math.sin(orbit) * radius * 0.65
      const nextX = origin.x + (aimX - origin.x) * rush
      const nextZ = origin.z + (aimZ - origin.z) * rush
      const prevX = shark.position.x
      const prevZ = shark.position.z
      shark.position.set(
        nextX,
        -1.78 + Math.sin(clock.elapsedTime * 3.2 + index) * 0.05,
        nextZ,
      )
      const dx = nextX - prevX
      const dz = nextZ - prevZ
      if (Math.hypot(dx, dz) > 0.001) shark.rotation.y = Math.atan2(-dz, dx)
      const tail = shark.children[0]?.children[1]
      if (tail) tail.rotation.y = Math.sin(clock.elapsedTime * 9 + index) * 0.35
    })

    const bubbleAge = age - DROWN_FLOAT - DROWN_SINK
    bubbles.current.forEach((bubble, index) => {
      if (!bubble) return
      const spec = BUBBLES[index]
      const local = bubbleAge - spec.delay
      const rising = drown.active && local > 0 && local < spec.rise
      bubble.visible = rising
      if (!rising) return
      const t = local / spec.rise
      bubble.position.set(
        drown.x + spec.drift + Math.sin(local * 6) * 0.08,
        -2.35 + t * (SURFACE_Y + 0.12 - -2.35),
        drown.z + Math.cos(local * 5 + index) * 0.07,
      )
      const pop = t > 0.82 ? 1 + (t - 0.82) * 4 : 1
      bubble.scale.setScalar((0.55 + t * 0.7) * pop)
      const mesh = bubble.children[0] as { material?: { opacity?: number } } | undefined
      const material = mesh?.material
      if (material && typeof material.opacity === 'number') {
        material.opacity = t > 0.82 ? 1 - (t - 0.82) / 0.18 : 0.75
      }
    })
  })

  return (
    <group>
      {SHARKS.map((shark, index) => (
        <group
          key={shark.x}
          ref={(node) => {
            sharks.current[index] = node
          }}
          visible={false}
          position={[shark.x, -1.78, shark.z]}
        >
          <Shark />
        </group>
      ))}
      {BUBBLES.map((bubble, index) => (
        <group
          key={bubble.delay}
          ref={(node) => {
            bubbles.current[index] = node
          }}
          visible={false}
        >
          <ToonMesh color="#d7fff8" opacity={0.75} outline={1.2}>
            <sphereGeometry args={[0.09, 8, 8]} />
          </ToonMesh>
        </group>
      ))}
    </group>
  )
}

function Shark() {
  return (
    <group scale={1.15}>
      <ToonMesh scale={[1.45, 0.42, 0.34]} color="#5c6b78" outline={2.2}>
        <sphereGeometry args={[0.36, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[-0.48, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} color="#46525e" outline={1.4}>
        <coneGeometry args={[0.16, 0.36, 6]} />
      </ToonMesh>
      <ToonMesh position={[0.02, 0.26, 0]} rotation={[0, 0, -0.5]} color="#3e4852" outline={1.3}>
        <coneGeometry args={[0.1, 0.3, 5]} />
      </ToonMesh>
      <ToonMesh position={[0.12, -0.04, 0.18]} rotation={[0.7, 0.2, 0]} color="#46525e" outline={1.2}>
        <coneGeometry args={[0.07, 0.2, 5]} />
      </ToonMesh>
      <ToonMesh position={[0.12, -0.04, -0.18]} rotation={[-0.7, -0.2, 0]} color="#46525e" outline={1.2}>
        <coneGeometry args={[0.07, 0.2, 5]} />
      </ToonMesh>
      <ToonMesh position={[0.34, 0.05, 0.09]} color="#141820" outline={1}>
        <sphereGeometry args={[0.04, 6, 6]} />
      </ToonMesh>
    </group>
  )
}
