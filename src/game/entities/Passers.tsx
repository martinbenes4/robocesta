import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'

import { passerWake } from '../waterWakes'
import { ToonMesh } from './ToonMesh'

const KINDS = ['whale', 'octopus', 'dolphins', 'turtles'] as const
type Kind = (typeof KINDS)[number]

const DEPTH: Record<Kind, number> = {
  whale: -1.72,
  octopus: -1.85,
  dolphins: -1.55,
  turtles: -1.48,
}

export function Passers() {
  const root = useRef<Group>(null)
  const kind = useRef<Kind | null>(null)
  const nextAt = useRef(-1)
  const run = useRef({ from: -16, to: 54, z: 0, speed: 1.2, t0: 0, dir: 1 })

  useFrame(({ clock }) => {
    const group = root.current
    if (!group) return
    const t = clock.elapsedTime
    if (nextAt.current < 0) nextAt.current = t + 7 + Math.random() * 9
    if (!kind.current) {
      group.visible = false
      passerWake.on = 0
      if (t < nextAt.current) return
      const next = KINDS[Math.floor(Math.random() * KINDS.length)]
      const dir = Math.random() < 0.5 ? 1 : -1
      kind.current = next
      run.current = {
        from: dir > 0 ? -16 : 54,
        to: dir > 0 ? 54 : -16,
        z: (Math.random() - 0.5) * 5,
        speed: next === 'whale' ? 0.85 : 1.35 + Math.random() * 0.35,
        t0: t,
        dir,
      }
      group.visible = true
      group.children.forEach((child) => {
        child.visible = child.name === next
      })
    }
    const current = kind.current
    const { from, to, z, speed, t0, dir } = run.current
    const traveled = (t - t0) * speed
    if (traveled > Math.abs(to - from) + 1) {
      kind.current = null
      nextAt.current = t + 26 + Math.random() * 30
      group.visible = false
      passerWake.on = 0
      return
    }
    passerWake.x = from + dir * traveled
    passerWake.z = z
    passerWake.on = 1
    const bob = Math.sin(t * 0.9) * 0.06
    group.position.set(from + dir * traveled, DEPTH[current] + bob, z)
    group.rotation.y = dir > 0 ? 0 : Math.PI
    const tail = group.getObjectByName(`${current}-tail`)
    if (tail) tail.rotation.y = Math.sin(t * (current === 'whale' ? 1.6 : 2.4)) * 0.35
    if (current === 'octopus') {
      for (let arm = 0; arm < 8; arm += 1) {
        const tentacle = group.getObjectByName(`tentacle-${arm}`)
        if (tentacle) tentacle.rotation.z = Math.sin(t * 1.5 + arm) * 0.35
      }
    }
    if (current === 'dolphins') {
      for (let dolphin = 0; dolphin < 5; dolphin += 1) {
        const body = group.getObjectByName(`dolphin-${dolphin}`)
        if (!body) continue
        body.position.y = Math.sin(t * 2.1 + dolphin) * 0.12
      }
    }
    if (current === 'turtles') {
      for (let turtle = 0; turtle < 3; turtle += 1) {
        const flipper = group.getObjectByName(`flipper-${turtle}`)
        if (flipper) flipper.rotation.z = Math.sin(t * 2.2 + turtle) * 0.5
      }
    }
  })

  return (
    <group>
      <ResidentTurtles />
      <group ref={root} visible={false}>
      <Whale />
      <Octopus />
      <DolphinSchool />
      <TurtleSchool />
      </group>
    </group>
  )
}

const TURTLE_COUNT = 3
const TURTLE_RIVER = { minX: -12, maxX: 48, minZ: -6.5, maxZ: 6.5 }

type TurtleSwim = {
  x: number
  z: number
  heading: number
  speed: number
  phase: number
  aimX: number
  aimZ: number
}

function residentTurtle(index: number): TurtleSwim {
  const lane = [-4.4, 1.8, 5.6][index] ?? 0
  return {
    x: 4 + index * 14,
    z: lane,
    heading: index === 1 ? Math.PI : 0,
    speed: 0.34 + index * 0.05,
    phase: index * 1.6,
    aimX: 18 + index * 7,
    aimZ: lane,
  }
}

function nextTurtleAim(fromX: number, fromZ: number) {
  const dir = Math.random() < 0.5 ? 1 : -1
  let x = fromX + dir * (7 + Math.random() * 10)
  x = Math.min(TURTLE_RIVER.maxX, Math.max(TURTLE_RIVER.minX, x))
  if (Math.abs(x - fromX) < 4) x = fromX > 16 ? fromX - 9 : fromX + 9
  const z = Math.min(TURTLE_RIVER.maxZ, Math.max(TURTLE_RIVER.minZ, fromZ + (Math.random() - 0.5) * 4))
  return { x, z }
}

function ResidentTurtles() {
  const turtles = useRef<Array<Group | null>>([])
  const swim = useRef<TurtleSwim[]>(Array.from({ length: TURTLE_COUNT }, (_, index) => residentTurtle(index)))

  useFrame(({ clock }, dt) => {
    const frame = Math.min(dt, 0.05)
    const time = clock.elapsedTime
    swim.current.forEach((state, index) => {
      const turtle = turtles.current[index]
      if (!turtle) return
      if (Math.hypot(state.aimX - state.x, state.aimZ - state.z) < 1.2) {
        const aim = nextTurtleAim(state.x, state.z)
        state.aimX = aim.x
        state.aimZ = aim.z
      }
      const desired = Math.atan2(-(state.aimZ - state.z), state.aimX - state.x)
      const turn = Math.atan2(Math.sin(desired - state.heading), Math.cos(desired - state.heading))
      state.heading += turn * Math.min(1, frame * 0.9)
      const step = state.speed * frame
      state.x += Math.cos(state.heading) * step
      state.z += -Math.sin(state.heading) * step
      state.x = Math.min(TURTLE_RIVER.maxX, Math.max(TURTLE_RIVER.minX, state.x))
      state.z = Math.min(TURTLE_RIVER.maxZ, Math.max(TURTLE_RIVER.minZ, state.z))
      turtle.position.set(state.x, -1.68 + Math.sin(time * 0.7 + state.phase) * 0.04, state.z)
      turtle.rotation.y = state.heading
      const flippers = turtle.getObjectByName('flippers')
      flippers?.children.forEach((child, side) => {
        child.rotation.x = Math.sin(time * 2.3 + state.phase) * (side === 0 ? 0.55 : -0.55)
      })
    })
  })

  return (
    <group>
      {Array.from({ length: TURTLE_COUNT }, (_, index) => (
        <group
          key={index}
          ref={(node) => {
            turtles.current[index] = node
          }}
        >
          <TurtleBody />
        </group>
      ))}
    </group>
  )
}

function TurtleBody() {
  return (
    <group>
      <ToonMesh position={[0, 0.05, 0]} scale={[0.78, 0.28, 0.86]} color="#3f6b45" outline={1.5}>
        <sphereGeometry args={[0.26, 10, 8]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.1, 0]} scale={[0.5, 0.16, 0.58]} color="#2d5336" outline={1.1}>
        <sphereGeometry args={[0.2, 8, 6]} />
      </ToonMesh>
      <ToonMesh position={[0.18, 0.02, 0]} color="#c5b48a" outline={1.1}>
        <sphereGeometry args={[0.075, 8, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.23, 0.03, 0.025]} color="#141820" outline={0}>
        <sphereGeometry args={[0.01, 6, 6]} />
      </ToonMesh>
      <ToonMesh position={[0.23, 0.03, -0.025]} color="#141820" outline={0}>
        <sphereGeometry args={[0.01, 6, 6]} />
      </ToonMesh>
      <group name="flippers">
        <ToonMesh position={[0.04, 0, 0.15]} rotation={[0, 0.45, 0]} color="#6d8a58" outline={1}>
          <boxGeometry args={[0.2, 0.016, 0.07]} />
        </ToonMesh>
        <ToonMesh position={[0.04, 0, -0.15]} rotation={[0, -0.45, 0]} color="#6d8a58" outline={1}>
          <boxGeometry args={[0.2, 0.016, 0.07]} />
        </ToonMesh>
      </group>
      <ToonMesh position={[-0.16, 0.02, 0]} rotation={[0, 0, 0.5]} scale={[0.8, 0.35, 1]} color="#6d8a58" outline={0.8}>
        <coneGeometry args={[0.045, 0.12, 4]} />
      </ToonMesh>
    </group>
  )
}

function Whale() {
  return (
    <group name="whale" visible={false}>
      <ToonMesh position={[0.1, -0.18, 0]} scale={[1.7, 0.35, 0.55]} color="#d5dee6" outline={1.8}>
        <sphereGeometry args={[0.7, 12, 8]} />
      </ToonMesh>
      <ToonMesh scale={[2.4, 0.7, 0.62]} color="#6e7c8a" outline={2.2}>
        <sphereGeometry args={[0.7, 14, 10]} />
      </ToonMesh>
      <ToonMesh position={[1.15, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} color="#5d6b78" outline={1.6}>
        <coneGeometry args={[0.22, 0.55, 7]} />
      </ToonMesh>
      <ToonMesh position={[0.15, 0.42, 0]} rotation={[0, 0, -0.4]} color="#4e5c69" outline={1.4}>
        <coneGeometry args={[0.16, 0.38, 5]} />
      </ToonMesh>
      <ToonMesh position={[0.55, 0.16, 0.22]} color="#141820" outline={0}>
        <sphereGeometry args={[0.06, 6, 6]} />
      </ToonMesh>
      <group name="whale-tail" position={[-1.45, 0.05, 0]}>
        <ToonMesh position={[-0.15, 0.02, 0.28]} rotation={[0.4, 0.2, 0]} color="#5d6b78" outline={1.4}>
          <boxGeometry args={[0.45, 0.06, 0.28]} />
        </ToonMesh>
        <ToonMesh position={[-0.15, 0.02, -0.28]} rotation={[-0.4, -0.2, 0]} color="#5d6b78" outline={1.4}>
          <boxGeometry args={[0.45, 0.06, 0.28]} />
        </ToonMesh>
      </group>
    </group>
  )
}

function Octopus() {
  return (
    <group name="octopus" visible={false}>
      <ToonMesh color="#6b3a62" outline={2}>
        <sphereGeometry args={[0.32, 12, 10]} />
      </ToonMesh>
      <ToonMesh position={[0.18, 0.08, 0.1]} color="#f2efe6" outline={0.8}>
        <sphereGeometry args={[0.06, 8, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.22, 0.08, 0.12]} color="#141820" outline={0}>
        <sphereGeometry args={[0.028, 6, 6]} />
      </ToonMesh>
      {Array.from({ length: 8 }, (_, arm) => {
        const angle = (arm / 8) * Math.PI * 2
        return (
          <group
            key={arm}
            name={`tentacle-${arm}`}
            position={[Math.cos(angle) * 0.18, -0.18, Math.sin(angle) * 0.18]}
            rotation={[0.7, angle, 0]}
          >
            <ToonMesh position={[0, -0.28, 0]} color="#7a446c" outline={1.2}>
              <cylinderGeometry args={[0.025, 0.045, 0.55, 6]} />
            </ToonMesh>
          </group>
        )
      })}
    </group>
  )
}

function DolphinSchool() {
  const spots: Array<[number, number, number]> = [
    [0, 0, 0],
    [-0.85, 0.04, 0.5],
    [-0.9, -0.02, -0.45],
    [-1.6, 0.06, 0.15],
    [-1.55, 0, -0.22],
  ]
  return (
    <group name="dolphins" visible={false}>
      {spots.map((spot, index) => (
        <group key={spot.join(',')} name={`dolphin-${index}`} position={spot}>
          <ToonMesh scale={[1.15, 0.32, 0.26]} color="#7f9eb0" outline={1.6}>
            <sphereGeometry args={[0.28, 10, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.28, 0, 0]} rotation={[0, 0, -Math.PI / 2]} color="#6d8ca0" outline={1.2}>
            <coneGeometry args={[0.07, 0.18, 6]} />
          </ToonMesh>
          <ToonMesh position={[-0.28, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} color="#6d8ca0" outline={1.1}>
            <coneGeometry args={[0.08, 0.16, 5]} />
          </ToonMesh>
          <ToonMesh position={[0.16, 0.04, 0.08]} color="#141820" outline={0}>
            <sphereGeometry args={[0.02, 6, 6]} />
          </ToonMesh>
        </group>
      ))}
    </group>
  )
}

function TurtleSchool() {
  const spots: Array<[number, number, number]> = [
    [0, 0, 0],
    [-0.7, 0.02, 0.45],
    [-0.55, -0.02, -0.4],
  ]
  return (
    <group name="turtles" visible={false}>
      {spots.map((spot, index) => (
        <group key={spot.join(',')} position={spot}>
          <ToonMesh position={[0, 0.08, 0]} scale={[0.7, 0.35, 0.85]} color="#3f6b45" outline={1.6}>
            <sphereGeometry args={[0.28, 10, 8]} />
          </ToonMesh>
          <ToonMesh position={[0.22, 0.02, 0]} color="#c5b48a" outline={1.2}>
            <sphereGeometry args={[0.09, 8, 8]} />
          </ToonMesh>
          <group name={`flipper-${index}`}>
            <ToonMesh position={[0.02, 0, 0.2]} rotation={[0, 0.4, 0]} color="#6d8a58" outline={1.1}>
              <boxGeometry args={[0.22, 0.02, 0.1]} />
            </ToonMesh>
            <ToonMesh position={[0.02, 0, -0.2]} rotation={[0, -0.4, 0]} color="#6d8a58" outline={1.1}>
              <boxGeometry args={[0.22, 0.02, 0.1]} />
            </ToonMesh>
          </group>
        </group>
      ))}
    </group>
  )
}
