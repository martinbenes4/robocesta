import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { DROWN_FLOAT, DROWN_SINK, SURFACE_Y, drown } from '../drown'
import { ToonMesh } from './ToonMesh'

const SHARK_COUNT = 3

const BUBBLES = [
  { delay: 0, drift: 0.12, rise: 1.15 },
  { delay: 0.12, drift: -0.16, rise: 1.28 },
  { delay: 0.22, drift: 0.2, rise: 1.05 },
  { delay: 0.34, drift: -0.08, rise: 1.22 },
  { delay: 0.46, drift: 0.18, rise: 1.1 },
]

const RIVER = { minX: -14, maxX: 50, minZ: -7.5, maxZ: 7.5 }

type Swim = {
  x: number
  y: number
  z: number
  heading: number
  speed: number
  phase: number
  aimX: number
  aimZ: number
}

function resident(index: number): Swim {
  const lane = [-5.2, 0.6, 4.8][index] ?? 0
  return {
    x: -4 + index * 16,
    y: -1.84,
    z: lane,
    heading: index === 1 ? Math.PI : 0,
    speed: 0.78 + index * 0.12,
    phase: index * 2.1,
    aimX: 14 + index * 8,
    aimZ: lane,
  }
}

function nextPatrol(fromX: number, fromZ: number) {
  const dir = Math.random() < 0.5 ? 1 : -1
  let x = fromX + dir * (9 + Math.random() * 12)
  x = Math.min(RIVER.maxX, Math.max(RIVER.minX, x))
  if (Math.abs(x - fromX) < 5) x = fromX > 18 ? fromX - 12 : fromX + 12
  const z = Math.min(RIVER.maxZ, Math.max(RIVER.minZ, fromZ + (Math.random() - 0.5) * 6))
  return { x, z }
}

export function Predators() {
  const sharks = useRef<Array<Group | null>>([])
  const bubbles = useRef<Array<Group | null>>([])
  const swim = useRef<Swim[]>(Array.from({ length: SHARK_COUNT }, (_, index) => resident(index)))
  const hunting = useRef(false)

  useFrame(({ clock }, dt) => {
    const frame = Math.min(dt, 0.05)
    const time = clock.elapsedTime
    if (hunting.current && !drown.active) {
      swim.current.forEach((state) => {
        const aim = nextPatrol(state.x, state.z)
        state.aimX = aim.x
        state.aimZ = aim.z
      })
    }
    hunting.current = drown.active

    swim.current.forEach((state, index) => {
      const shark = sharks.current[index]
      if (!shark) return
      shark.visible = true
      let aimX = state.aimX
      let aimZ = state.aimZ
      let pace = state.speed
      if (drown.active) {
        const cruise = drown.age * 0.35 + state.phase
        aimX = drown.x + Math.cos(cruise) * (0.85 + index * 0.28)
        aimZ = drown.z + Math.sin(cruise) * 0.7
        pace = state.speed * 1.45
      } else if (Math.hypot(aimX - state.x, aimZ - state.z) < 1.5) {
        const aim = nextPatrol(state.x, state.z)
        state.aimX = aim.x
        state.aimZ = aim.z
        aimX = aim.x
        aimZ = aim.z
      }
      const desired = Math.atan2(-(aimZ - state.z), aimX - state.x)
      const turn = Math.atan2(Math.sin(desired - state.heading), Math.cos(desired - state.heading))
      state.heading += turn * Math.min(1, frame * 1.2)
      state.heading += Math.sin(time * 0.7 + state.phase) * frame * 0.16
      const step = pace * frame
      state.x += Math.cos(state.heading) * step
      state.z += -Math.sin(state.heading) * step
      state.x = Math.min(RIVER.maxX, Math.max(RIVER.minX, state.x))
      state.z = Math.min(RIVER.maxZ, Math.max(RIVER.minZ, state.z))
      state.y = -1.84 + Math.sin(time * 0.9 + state.phase) * 0.06
      shark.position.set(state.x, state.y, state.z)
      shark.rotation.y = state.heading
      const body = shark.getObjectByName('body')
      const tail = shark.getObjectByName('tail')
      if (body) {
        body.rotation.z = Math.sin(time * 1.4 + state.phase) * 0.05 - turn * 0.25
        body.rotation.x = Math.sin(time * 0.9 + state.phase) * 0.04
      }
      if (tail) {
        tail.rotation.y = Math.sin(time * 3.2 + state.phase) * 0.42
      }
    })

    const bubbleAge = drown.age - DROWN_FLOAT - DROWN_SINK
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
      {Array.from({ length: SHARK_COUNT }, (_, index) => (
        <group
          key={index}
          ref={(node) => {
            sharks.current[index] = node
          }}
          visible={false}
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
    <group name="body" scale={1.05}>
      <ToonMesh position={[0.05, -0.07, 0]} scale={[1.15, 0.2, 0.24]} color="#d5dee6" outline={1.5}>
        <sphereGeometry args={[0.34, 10, 8]} />
      </ToonMesh>
      <ToonMesh scale={[1.85, 0.38, 0.3]} color="#3e4c59" outline={2}>
        <sphereGeometry args={[0.34, 12, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.5, -0.02, 0]} rotation={[0, 0, -Math.PI / 2]} color="#4c5b68" outline={1.4}>
        <coneGeometry args={[0.11, 0.32, 7]} />
      </ToonMesh>
      <ToonMesh position={[-0.08, 0.2, 0]} rotation={[0, 0, -0.35]} color="#2f3b46" outline={1.3}>
        <coneGeometry args={[0.09, 0.28, 5]} />
      </ToonMesh>
      <ToonMesh position={[-0.28, 0.1, 0]} rotation={[0, 0, -0.2]} color="#2f3b46" outline={1.1}>
        <coneGeometry args={[0.045, 0.12, 5]} />
      </ToonMesh>
      <ToonMesh position={[0.16, -0.1, 0.16]} rotation={[0.55, 0.35, 0.15]} color="#35424d" outline={1.2}>
        <boxGeometry args={[0.32, 0.018, 0.12]} />
      </ToonMesh>
      <ToonMesh position={[0.16, -0.1, -0.16]} rotation={[-0.55, -0.35, -0.15]} color="#35424d" outline={1.2}>
        <boxGeometry args={[0.32, 0.018, 0.12]} />
      </ToonMesh>
      {[0.02, 0.07, 0.12, 0.17].map((x) => (
        <ToonMesh key={x} position={[x, 0.02, 0.1]} color="#1a222a" outline={0.8}>
          <boxGeometry args={[0.012, 0.07, 0.012]} />
        </ToonMesh>
      ))}
      <ToonMesh position={[0.34, 0.05, 0.09]} color="#e7eef3" outline={0.8}>
        <sphereGeometry args={[0.042, 8, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.372, 0.05, 0.1]} color="#141820" outline={0}>
        <sphereGeometry args={[0.02, 6, 6]} />
      </ToonMesh>
      <group name="tail" position={[-0.58, 0.02, 0]}>
        <ToonMesh position={[-0.02, 0.12, 0]} rotation={[0, 0, 0.85]} color="#35424d" outline={1.3}>
          <coneGeometry args={[0.08, 0.4, 5]} />
        </ToonMesh>
        <ToonMesh position={[-0.04, -0.08, 0]} rotation={[0, 0, 2.35]} color="#35424d" outline={1.2}>
          <coneGeometry args={[0.06, 0.24, 5]} />
        </ToonMesh>
      </group>
    </group>
  )
}
