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
      state.y = -1.98 + Math.sin(time * 0.9 + state.phase) * 0.05
      shark.position.set(state.x, state.y, state.z)
      shark.rotation.y = state.heading
      const body = shark.getObjectByName('body')
      const peduncle = shark.getObjectByName('peduncle')
      const tail = shark.getObjectByName('tail')
      const stroke = Math.sin(time * 2.8 + state.phase)
      if (body) {
        body.rotation.z = Math.sin(time * 1.4 + state.phase) * 0.04 - turn * 0.22
        body.rotation.x = Math.sin(time * 0.9 + state.phase) * 0.035
      }
      if (peduncle) peduncle.rotation.y = stroke * 0.2
      if (tail) tail.rotation.y = Math.sin(time * 2.8 + state.phase + 0.65) * 0.55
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
    <group name="body">
      <ToonMesh position={[0.04, -0.07, 0]} scale={[1.15, 0.16, 0.24]} color="#e7eef2" outline={1.3}>
        <sphereGeometry args={[0.32, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.02, 0.02, 0]} scale={[1.2, 0.34, 0.3]} color="#3e4c59" outline={1.8}>
        <sphereGeometry args={[0.34, 12, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.4, 0.02, 0]} scale={[0.58, 0.28, 0.26]} color="#45525f" outline={1.4}>
        <sphereGeometry args={[0.3, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.64, -0.005, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.82]} color="#526170" outline={1.3}>
        <coneGeometry args={[0.09, 0.34, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.58, -0.075, 0]} scale={[0.28, 0.035, 0.1]} color="#1a2228" outline={0}>
        <sphereGeometry args={[0.22, 8, 6]} />
      </ToonMesh>
      <ToonMesh position={[0.08, 0.2, 0]} rotation={[0, 0, -0.62]} scale={[1, 1, 0.28]} color="#2a3640" outline={1.2}>
        <coneGeometry args={[0.09, 0.46, 4]} />
      </ToonMesh>
      <ToonMesh position={[0.22, -0.05, 0.12]} rotation={[1.05, 0.7, 0.15]} scale={[1, 1, 0.22]} color="#35424d" outline={1.1}>
        <coneGeometry args={[0.075, 0.5, 4]} />
      </ToonMesh>
      <ToonMesh position={[0.22, -0.05, -0.12]} rotation={[-1.05, -0.7, -0.15]} scale={[1, 1, 0.22]} color="#35424d" outline={1.1}>
        <coneGeometry args={[0.075, 0.5, 4]} />
      </ToonMesh>
      <ToonMesh position={[-0.08, -0.11, 0.07]} rotation={[0.85, 0.25, 0.55]} scale={[1, 1, 0.28]} color="#35424d" outline={0.9}>
        <coneGeometry args={[0.04, 0.2, 4]} />
      </ToonMesh>
      <ToonMesh position={[-0.08, -0.11, -0.07]} rotation={[-0.85, -0.25, -0.55]} scale={[1, 1, 0.28]} color="#35424d" outline={0.9}>
        <coneGeometry args={[0.04, 0.2, 4]} />
      </ToonMesh>
      {[0.3, 0.35, 0.4, 0.45, 0.5].map((x) => (
        <group key={x}>
          <ToonMesh position={[x, 0.01, 0.09]} color="#1a222a" outline={0.6}>
            <boxGeometry args={[0.012, 0.07, 0.01]} />
          </ToonMesh>
          <ToonMesh position={[x, 0.01, -0.09]} color="#1a222a" outline={0.6}>
            <boxGeometry args={[0.012, 0.07, 0.01]} />
          </ToonMesh>
        </group>
      ))}
      {[0.09, -0.09].map((z) => (
        <group key={z}>
          <ToonMesh position={[0.48, 0.045, z]} color="#e7eef3" outline={0.7}>
            <sphereGeometry args={[0.038, 8, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.505, 0.045, z * 1.08]} color="#141820" outline={0}>
            <sphereGeometry args={[0.018, 6, 6]} />
          </ToonMesh>
        </group>
      ))}
      <group name="peduncle" position={[-0.28, 0.02, 0]}>
        <ToonMesh position={[-0.16, 0, 0]} scale={[0.55, 0.16, 0.12]} color="#3a4854" outline={1.2}>
          <sphereGeometry args={[0.28, 8, 6]} />
        </ToonMesh>
        <ToonMesh position={[-0.22, 0.08, 0]} rotation={[0, 0, -0.4]} scale={[1, 1, 0.3]} color="#2a3640" outline={0.9}>
          <coneGeometry args={[0.035, 0.14, 4]} />
        </ToonMesh>
        <ToonMesh position={[-0.2, -0.07, 0]} rotation={[0, 0, 0.7]} scale={[1, 1, 0.3]} color="#2a3640" outline={0.9}>
          <coneGeometry args={[0.03, 0.13, 4]} />
        </ToonMesh>
        <ToonMesh position={[-0.28, 0, 0.05]} scale={[0.16, 0.045, 0.06]} color="#35424d" outline={0}>
          <sphereGeometry args={[0.2, 6, 4]} />
        </ToonMesh>
        <ToonMesh position={[-0.28, 0, -0.05]} scale={[0.16, 0.045, 0.06]} color="#35424d" outline={0}>
          <sphereGeometry args={[0.2, 6, 4]} />
        </ToonMesh>
        <group name="tail" position={[-0.38, 0, 0]}>
          <ToonMesh position={[-0.12, 0.16, 0]} rotation={[0, 0, 0.72]} scale={[1, 1, 0.22]} color="#2f3c48" outline={1.2}>
            <coneGeometry args={[0.07, 0.5, 4]} />
          </ToonMesh>
          <ToonMesh position={[-0.08, -0.08, 0]} rotation={[0, 0, 2.45]} scale={[1, 1, 0.22]} color="#35424d" outline={1.1}>
            <coneGeometry args={[0.05, 0.26, 4]} />
          </ToonMesh>
        </group>
      </group>
    </group>
  )
}
