import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Group,
  type Mesh,
  type MeshToonMaterial,
} from 'three'
import { toonGradient } from '../toon'
import { readMoveAxes, useGameStore } from '../../store/useGameStore'
import { moveBasis } from '../cameraRig'
import { DROWN_FLOAT, DROWN_SINK, DROWN_TOTAL, drown, resetDrown } from '../drown'
import { splash } from '../waterWakes'
import { levelAt } from '../levels'
import { robotBodyRef } from '../robotBody'
import { ToonMesh } from './ToonMesh'
import { HumanChest, HumanLegs, SpiderBody, SpiderLegs } from './RobotBodies'

const CAPSULE_HALF = 0.32
const CAPSULE_RADIUS = 0.4
const FEET = CAPSULE_HALF + CAPSULE_RADIUS
const GROUND_REACH = FEET + 0.16

const MOTION = {
  tank: { speed: 7.2, jump: 11, turn: 5.5, accel: 8, brake: 18, air: 1.5, gravity: 1, damping: 0.45 },
  human: { speed: 8.2, jump: 12.2, turn: 12, accel: 16, brake: 8, air: 7, gravity: 1, damping: 0.05 },
  spider: { speed: 9.2, jump: 12, turn: 18, accel: 32, brake: 26, air: 14, gravity: 1.12, damping: 0.02 },
} as const

function motionFor(kind: 'tank' | 'human' | 'spider' | null) {
  return MOTION[kind ?? 'tank']
}

export function Robot() {
  const kind = useGameStore((state) => state.robot)
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const shadow = useRef<Group>(null)
  const thrust = useRef<Group>(null)
  const smoke = useRef<Group>(null)
  const thrustUntil = useRef(0)
  const smokeUntil = useRef(0)
  const wasGrounded = useRef(false)
  const stamps = useRef<Array<Group | null>>([])
  const stampBorn = useRef<number[]>(Array.from({ length: STAMP_COUNT }, () => -1))
  const stampCursor = useRef(0)
  const stampMount = useRef<StampMount[]>(
    Array.from({ length: STAMP_COUNT }, () => ({
      body: null,
      localX: 0,
      localY: 0,
      localZ: 0,
      yaw: 0,
    })),
  )
  const lastStamp = useRef<{ x: number; z: number } | null>(null)
  const bootSide = useRef<1 | -1>(1)
  const facing = useRef(0)
  const wasJumpHeld = useRef<boolean | null>(null)
  const wasSuperHeld = useRef<boolean | null>(null)
  const fell = useRef(false)
  const rescueUntil = useRef(0)
  const carry = useRef(0)
  const coyote = useRef(0)
  const mantleUntil = useRef(0)
  const { world, rapier } = useRapier()
  const ray = useRef(new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }))
  const wallRay = useRef(new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }))

  useFrame(({ clock }, dt) => {
    try {
    const rigidBody = body.current
    if (!rigidBody) return

    const frame = Math.min(dt, 0.05)
    const state = useGameStore.getState()
    const translation = rigidBody.translation()
    const playingEarly = state.status === 'playing' && state.robot !== null
    const superHeld = state.superTouch || state.superKey
    if (wasSuperHeld.current === null) wasSuperHeld.current = superHeld
    const superPressed = playingEarly && superHeld && !wasSuperHeld.current && state.superLeft > 0
    wasSuperHeld.current = superHeld
    const tuneEarly = motionFor(state.robot)

    if (
      translation.y < levelAt(state.level).fallY &&
      !fell.current &&
      clock.elapsedTime > rescueUntil.current
    ) {
      fell.current = true
      drown.active = true
      drown.age = 0
      drown.x = translation.x
      drown.y = translation.y
      drown.z = translation.z
      splash.x = translation.x
      splash.z = translation.z
      splash.time = clock.elapsedTime
      splash.power = 1
      rigidBody.setGravityScale(0, true)
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true)
      rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true)
    }
    let burstOut = false
    if (fell.current && superPressed && drown.age < DROWN_FLOAT + DROWN_SINK) {
      state.spendSuper()
      fell.current = false
      burstOut = true
      resetDrown()
      rescueUntil.current = clock.elapsedTime + 0.85
      rigidBody.setGravityScale(tuneEarly.gravity, true)
      rigidBody.setLinearDamping(tuneEarly.damping)
      const leap = Math.cos(facing.current)
      const side = Math.sin(facing.current)
      rigidBody.setLinvel({ x: leap * 8, y: 18, z: -side * 8 }, true)
      rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true)
      splash.x = translation.x
      splash.z = translation.z
      splash.time = clock.elapsedTime
      splash.power = 2.8
      if (visual.current) visual.current.rotation.z = 0
      thrustUntil.current = clock.elapsedTime + 0.95
      smokeUntil.current = clock.elapsedTime + 0.95 + 2.6
      exhaust.boost = 1
    }
    if (fell.current) {
      drown.age += frame
      const age = drown.age
      const surface = -1.18
      let y = surface + Math.sin(age * 3.4) * 0.07
      if (age >= DROWN_FLOAT) {
        const sink = Math.min(1, (age - DROWN_FLOAT) / DROWN_SINK)
        y = surface + (-2.85 - surface) * sink * sink
      }
      rigidBody.setTranslation({ x: drown.x, y, z: drown.z }, true)
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true)
      drown.y = y
      if (visual.current) {
        visual.current.rotation.y = facing.current
        const sink = age < DROWN_FLOAT ? 0 : Math.min(1, (age - DROWN_FLOAT) / DROWN_SINK)
        visual.current.rotation.z = Math.sin(age * 2.2) * 0.12 * (1 - sink) - sink * 0.55
      }
      if (age >= DROWN_TOTAL) {
        resetDrown()
        state.restart()
      }
      return
    }

    const groundRay = ray.current
    groundRay.origin.x = translation.x
    groundRay.origin.y = translation.y
    groundRay.origin.z = translation.z
    const hit = world.castRayAndGetNormal(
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

    const playing = state.status === 'playing' && state.robot !== null
    const tune = motionFor(state.robot)
    rigidBody.setGravityScale(tune.gravity, true)
    rigidBody.setLinearDamping(grounded ? tune.damping : 0)
    if (grounded) coyote.current = 0.14
    else coyote.current = Math.max(0, coyote.current - frame)
    const axes = playing ? readMoveAxes() : { x: 0, y: 0 }
    const wishX =
      (axes.y * moveBasis.forwardX + axes.x * moveBasis.rightX) * tune.speed
    const wishZ =
      (axes.y * moveBasis.forwardZ + axes.x * moveBasis.rightZ) * tune.speed

    const jumpHeld = state.jumpTouch || state.jumpKey
    if (wasJumpHeld.current === null) wasJumpHeld.current = jumpHeld
    const jumpPressed = playing && jumpHeld && !wasJumpHeld.current
    wasJumpHeld.current = jumpHeld

    const velocity = rigidBody.linvel()
    const horizontal = Math.hypot(velocity.x, velocity.z)
    if (grounded) carry.current = horizontal
    let wallNormal: { x: number; z: number } | null = null
    if (playing && jumpPressed && horizontal < 1.4) {
      const fx = Math.cos(facing.current)
      const fz = -Math.sin(facing.current)
      const ahead = wallRay.current
      ahead.origin.x = translation.x
      ahead.origin.y = translation.y
      ahead.origin.z = translation.z
      ahead.dir.x = fx
      ahead.dir.y = 0
      ahead.dir.z = fz
      const hit = world.castRayAndGetNormal(ahead, 0.62, true, undefined, undefined, undefined, rigidBody)
      if (hit && Math.abs(hit.normal.y) < 0.45 && hit.timeOfImpact < 0.58) {
        wallNormal = { x: hit.normal.x, z: hit.normal.z }
      }
    }
    let edgeStuck = false
    let lipOffset: { x: number; z: number } | null = null
    if (playing && jumpPressed && !grounded && coyote.current <= 0 && horizontal < 0.7 && Math.abs(velocity.y) < 1.8) {
      const fx = Math.cos(facing.current)
      const fz = -Math.sin(facing.current)
      const rx = Math.sin(facing.current)
      const rz = Math.cos(facing.current)
      const nearLip = (ox: number, oz: number) => {
        groundRay.origin.x = translation.x + ox
        groundRay.origin.y = translation.y + 0.05
        groundRay.origin.z = translation.z + oz
        const found = world.castRayAndGetNormal(
          groundRay,
          FEET + 0.5,
          true,
          undefined,
          undefined,
          undefined,
          rigidBody,
        )
        return !!found && found.normal.y > 0.3 && found.timeOfImpact <= FEET + 0.42
      }
      const offsets = [
        { x: -fx * 0.42, z: -fz * 0.42 },
        { x: fx * 0.42, z: fz * 0.42 },
        { x: rx * 0.42, z: rz * 0.42 },
        { x: -rx * 0.42, z: -rz * 0.42 },
      ]
      lipOffset = offsets.find((offset) => nearLip(offset.x, offset.z)) ?? null
      edgeStuck = lipOffset !== null
    }
    const canJump = grounded || coyote.current > 0 || edgeStuck
    const superHop = superPressed && grounded && translation.y > levelAt(state.level).fallY
    if (superHop) {
      state.spendSuper()
      thrustUntil.current = clock.elapsedTime + 0.85
      smokeUntil.current = clock.elapsedTime + 0.85 + 2.6
      exhaust.boost = 1
    }
    const hop = jumpPressed && canJump
    if (hop) coyote.current = 0
    if (hop && wallNormal) {
      rigidBody.setTranslation(
        {
          x: translation.x + wallNormal.x * 0.16,
          y: translation.y + 0.06,
          z: translation.z + wallNormal.z * 0.16,
        },
        true,
      )
      mantleUntil.current = clock.elapsedTime + 0.2
    } else if (hop && lipOffset) {
      rigidBody.setTranslation(
        {
          x: translation.x + lipOffset.x * 0.55,
          y: translation.y + 0.22,
          z: translation.z + lipOffset.z * 0.55,
        },
        true,
      )
      mantleUntil.current = clock.elapsedTime + 0.12
    }
    const mantling = clock.elapsedTime < mantleUntil.current
    const nextY = superHop || burstOut ? 18 : hop ? tune.jump : velocity.y
    const pushing = wishX !== 0 || wishZ !== 0
    if (hop && pushing) carry.current = Math.max(carry.current, tune.speed)
    if (!burstOut) {
      let targetX = wishX + (grounded ? platformVelocity.x : 0)
      let targetZ = wishZ + (grounded ? platformVelocity.z : 0)
      let rate = !playing ? 24 : grounded ? (pushing ? tune.accel : tune.brake) : tune.air
      if (playing && !grounded) {
        const wishMag = Math.hypot(wishX, wishZ)
        let dirX = velocity.x
        let dirZ = velocity.z
        if (wishMag > 0.05) {
          const steer = 1 - Math.exp(-tune.air * frame)
          const tx = wishX / wishMag
          const tz = wishZ / wishMag
          const cx = horizontal > 0.15 ? velocity.x / horizontal : tx
          const cz = horizontal > 0.15 ? velocity.z / horizontal : tz
          dirX = cx + (tx - cx) * steer
          dirZ = cz + (tz - cz) * steer
        }
        const length = Math.hypot(dirX, dirZ) || 1
        const kept = Math.max(carry.current, pushing ? tune.speed : horizontal)
        targetX = (dirX / length) * kept
        targetZ = (dirZ / length) * kept
        rate = 24
      }
      if (mantling) {
        targetX = 0
        targetZ = 0
        rate = 24
      }
      const blend = 1 - Math.exp(-rate * frame)
      rigidBody.setLinvel(
        {
          x: velocity.x + (targetX - velocity.x) * blend,
          y: nextY,
          z: velocity.z + (targetZ - velocity.z) * blend,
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
      facing.current += delta * (1 - Math.exp(-tune.turn * frame))
    }
    if (visual.current) visual.current.rotation.y = facing.current

    const pace = Math.min(Math.hypot(velocity.x, velocity.z), 8)
    const swing = Math.sin(clock.elapsedTime * 9) * pace * 0.04
    if (armL.current) armL.current.rotation.x = swing
    if (armR.current) armR.current.rotation.x = -swing
    const surface = hit?.collider.parent() ?? null
    const onDeck = Boolean(surface) && !!hit && hit.normal.y > 0.65 && !hit.collider.isSensor()
    if (grounded && hit && surface && onDeck && speed > 0.55) {
      const prev = lastStamp.current
      const traveled = prev
        ? Math.hypot(translation.x - prev.x, translation.z - prev.z)
        : Infinity
      const stride = state.robot === 'human' ? 0.42 : state.robot === 'spider' ? 0.5 : 0.12
      if (traveled >= stride) {
        lastStamp.current = { x: translation.x, z: translation.z }
        const yaw = facing.current
        const cos = Math.cos(yaw)
        const sin = Math.sin(yaw)
        const groundY = translation.y - hit.timeOfImpact + 0.03
        const origin = surface.translation()
        const spin = surface.rotation()
        const bodyYaw = Math.atan2(
          2 * (spin.w * spin.y + spin.z * spin.x),
          1 - 2 * (spin.y * spin.y + spin.z * spin.z),
        )
        const marks: Array<{ x: number; z: number; yaw: number; kind: StampKind }> = []
        if (state.robot === 'human' || state.robot === 'spider') {
          const soles: Array<{ x: number; y: number; z: number }> = []
          visual.current?.traverse((node) => {
            if (node.name !== 'sole') return
            node.getWorldPosition(footPoint)
            soles.push({ x: footPoint.x, y: footPoint.y, z: footPoint.z })
          })
          const lowest = soles.reduce((min, sole) => Math.min(min, sole.y), Infinity)
          let used = soles.filter((sole) => sole.y <= lowest + 0.12)
          if (state.robot === 'human') {
            const want = bootSide.current
            bootSide.current = want === 1 ? -1 : 1
            const onSide = soles.filter((sole) => Math.sign(sole.z - translation.z) === want)
            used = (onSide.length > 0 ? onSide : soles).slice(0, 1)
          }
          for (const sole of used) {
            const dx = sole.x - translation.x
            const dz = sole.z - translation.z
            marks.push({
              x: sole.x,
              z: sole.z,
              yaw: state.robot === 'spider' ? Math.atan2(-dz, dx) : yaw,
              kind: state.robot === 'spider' ? 'pad' : 'boot',
            })
          }
        } else {
          for (const side of [1, -1] as const) {
            marks.push({
              x: translation.x + cos * -0.04 + sin * side * 0.5,
              z: translation.z - sin * -0.04 + cos * side * 0.5,
              yaw,
              kind: 'tread',
            })
          }
        }
        for (const markAt of marks) {
          const index = stampCursor.current % STAMP_COUNT
          stampCursor.current += 1
          const mark = stamps.current[index]
          if (!mark) continue
          const patch = mark.children[0] as Mesh | undefined
          if (patch) {
            patch.geometry = markAt.kind === 'boot' ? bootGeometry : markAt.kind === 'pad' ? padGeometry : treadGeometry
            if (!patch.userData.ownMaterial && !Array.isArray(patch.material)) {
              patch.material = patch.material.clone()
              patch.userData.ownMaterial = true
            }
            const material = patch.material
            if (!Array.isArray(material)) {
              ;(material as MeshToonMaterial).color.set(
                markAt.kind === 'pad' ? '#241c16' : markAt.kind === 'boot' ? '#5a4632' : '#3a3228',
              )
            }
          }
          stampQuat.set(spin.x, spin.y, spin.z, spin.w).invert()
          stampVec
            .set(markAt.x - origin.x, groundY - origin.y, markAt.z - origin.z)
            .applyQuaternion(stampQuat)
          const mount = stampMount.current[index]
          mount.body = surface
          mount.localX = stampVec.x
          mount.localY = stampVec.y
          mount.localZ = stampVec.z
          mount.yaw = markAt.yaw - bodyYaw
          mark.visible = true
          stampBorn.current[index] = clock.elapsedTime
        }
      }
    }
    const now = clock.elapsedTime
    for (let i = 0; i < STAMP_COUNT; i += 1) {
      const born = stampBorn.current[i]
      if (born < 0) continue
      const mark = stamps.current[i]
      const mount = stampMount.current[i]
      if (!mark || !mount.body) continue
      try {
        const origin = mount.body.translation()
        const spin = mount.body.rotation()
        stampQuat.set(spin.x, spin.y, spin.z, spin.w)
        stampVec.set(mount.localX, mount.localY, mount.localZ).applyQuaternion(stampQuat)
        mark.position.set(origin.x + stampVec.x, origin.y + stampVec.y, origin.z + stampVec.z)
        const bodyYaw = Math.atan2(
          2 * (spin.w * spin.y + spin.z * spin.x),
          1 - 2 * (spin.y * spin.y + spin.z * spin.z),
        )
        mark.rotation.y = mount.yaw + bodyYaw
      } catch {
        mark.visible = false
        stampBorn.current[i] = -1
        mount.body = null
        continue
      }
      const patch = mark.children[0] as Mesh | undefined
      if (!patch || Array.isArray(patch.material)) continue
      const age = now - born
      patch.material.opacity = age < 3 ? 0.58 - (age / 3) * 0.38 : 0.2
    }

    const landed = grounded && !wasGrounded.current
    const launched = !grounded && wasGrounded.current
    wasGrounded.current = grounded
    if (landed) {
      const impact = Math.min(Math.abs(velocity.y), 16)
      suspension.velocity += impact * 2.6
      suspension.pitchVelocity += impact * 1.5
      bodyPose.squatVelocity += impact * 3.2
      bodyPose.pitchVelocity -= impact * 2.1
    }
    if (jumpPressed) {
      suspension.velocity -= 2.4
      suspension.pitchVelocity -= 1.3
      bodyPose.squatVelocity -= 3.4
      bodyPose.pitchVelocity += 2.4
    } else if (launched) {
      suspension.velocity -= 1.1
      suspension.pitchVelocity -= 0.55
      bodyPose.squatVelocity -= 1.4
      bodyPose.pitchVelocity += 0.8
    }
    const rest = grounded ? 0.018 : -0.055
    suspension.velocity += ((rest - suspension.offset) * 82 - suspension.velocity * 8.2) * frame
    suspension.offset = Math.max(-0.07, Math.min(0.055, suspension.offset + suspension.velocity * frame))
    const pitchRest = grounded ? 0 : -0.045
    suspension.pitchVelocity +=
      ((pitchRest - suspension.pitch) * 68 - suspension.pitchVelocity * 6.5) * frame
    suspension.pitch = Math.max(
      -0.14,
      Math.min(0.16, suspension.pitch + suspension.pitchVelocity * frame),
    )
    const bodyRest = grounded ? 0.012 : -0.03
    bodyPose.squatVelocity +=
      ((bodyRest - bodyPose.squat) * 54 - bodyPose.squatVelocity * 6.2) * frame
    bodyPose.squat = Math.max(
      -0.045,
      Math.min(0.08, bodyPose.squat + bodyPose.squatVelocity * frame),
    )
    const bodyPitchRest = grounded ? 0 : 0.04
    bodyPose.pitchVelocity +=
      ((bodyPitchRest - bodyPose.pitch) * 48 - bodyPose.pitchVelocity * 5.4) * frame
    bodyPose.pitch = Math.max(
      -0.24,
      Math.min(0.22, bodyPose.pitch + bodyPose.pitchVelocity * frame),
    )
    if (torso.current) {
      torso.current.position.y = -bodyPose.squat
      torso.current.rotation.z = bodyPose.pitch
    }
    if (jumpPressed) {
      thrustUntil.current = clock.elapsedTime + 0.62
      smokeUntil.current = clock.elapsedTime + 0.62 + 2.6
    }
    if (landed && smokeUntil.current > clock.elapsedTime) exhaust.swirl = 1
    exhaust.swirl = Math.max(0, exhaust.swirl - frame * 1.25)
    const plumes = thrust.current
    const burn = thrustUntil.current - clock.elapsedTime
    if (plumes) {
      plumes.visible = burn > 0
      if (burn > 0) {
        const flick =
          0.86 + Math.sin(clock.elapsedTime * 47) * 0.1 + Math.sin(clock.elapsedTime * 29) * 0.07
        const power = Math.min(1, burn / 0.62)
        const boost = exhaust.boost
        const wide = (0.78 + flick * 0.28) * (1 + boost * 0.9)
        const long = power * (0.72 + flick * 0.62) * (1 + boost * 1.15)
        for (const flame of plumes.children) flame.scale.set(wide, long, wide)
      }
    }
    const smokeAge = clock.elapsedTime - thrustUntil.current
    const smokeLife = smokeUntil.current - thrustUntil.current
    const smokeLeft = smokeUntil.current - clock.elapsedTime
    const smokeT = smokeLife > 0 ? Math.min(1, Math.max(0, smokeAge / smokeLife)) : 1
    exhaust.fade =
      smokeAge > 0 && smokeLeft > 0
        ? Math.min(1, smokeAge / 0.28) * (1 - smokeT) ** 0.8
        : 0
    exhaust.boost = Math.max(0, exhaust.boost - frame * 1.05)
    const wisps = smoke.current
    if (wisps) {
      wisps.visible = exhaust.fade > 0
      if (exhaust.fade > 0) {
        const spread = 1 + Math.min(smokeAge, 1.6) * 0.08 + exhaust.swirl * 0.14
        wisps.scale.set(spread, 1, spread)
        wisps.rotation.y += (0.12 + exhaust.swirl * 2.2) * frame
      }
    }

    const blob = shadow.current
    if (blob) {
      if (hit) {
        const height = Math.max(0, hit.timeOfImpact - FEET)
        const fade = Math.max(0.12, 1 - height * 0.26)
        const shift = height * 0.16
        blob.visible = true
        blob.position.set(
          translation.x - shift * 0.45,
          translation.y - hit.timeOfImpact + 0.025,
          translation.z - shift * 0.28,
        )
        blob.rotation.y = facing.current
        const spread = (1 + height * 0.14) * (state.robot === 'spider' ? 1.5 : 1)
        blob.scale.setScalar(spread)
        blob.traverse((node) => {
          const mesh = node as Mesh
          if (!mesh.isMesh || Array.isArray(mesh.material)) return
          const base = mesh.userData.baseOpacity
          if (typeof base === 'number') mesh.material.opacity = base * fade
        })
      } else {
        blob.visible = false
      }
    }
    } catch (error) {
      if (import.meta.env.DEV) console.error(error)
    }
  })

  return (
    <>
      <RigidBody
        ref={(node) => {
          body.current = node
          robotBodyRef.current = node
        }}
        position={levelAt(useGameStore.getState().level).spawn}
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
          <group ref={torso} name="torso">
            {kind === 'spider' ? (
              <SpiderBody />
            ) : (
              <>
                {kind === 'human' ? <HumanChest /> : <Chassis />}
                <Head />
                <Arm side={1} arm={armL} />
                <Arm side={-1} arm={armR} />
              </>
            )}
          </group>
          {kind === 'human' ? <HumanLegs /> : null}
          {kind === 'spider' ? <SpiderLegs /> : null}
          {kind === 'tank' || kind === null ? (
            <>
              <Track side={1} />
              <Track side={-1} />
            </>
          ) : null}
          <Thrusters />
          <group ref={thrust} visible={false}>
            {ENGINES.map((position, index) => (
              <Plume key={position.join(',')} position={position} seed={index * 2.3} />
            ))}
          </group>
          <group ref={smoke} visible={false} position={[0, -0.34, 0]}>
            {SMOKE_PUFFS.map((puff, index) => (
              <Smoke
                key={index}
                position={[puff[0], puff[1], puff[2]]}
                scale={puff[3]}
                seed={index * 1.7}
              />
            ))}
          </group>
        </group>
      </RigidBody>
      <group ref={shadow}>
        <ShadowPatch width={1.15} depth={0.85} opacity={0.22} />
        <ShadowPatch position={[0.02, 0, 0.5]} width={0.95} depth={0.42} opacity={0.5} />
        <ShadowPatch position={[0.02, 0, -0.5]} width={0.95} depth={0.42} opacity={0.5} />
      </group>
      <TrackMarks stamps={stamps} />
    </>
  )
}

const STAMP_COUNT = 480

type SurfaceBody = {
  translation: () => { x: number; y: number; z: number }
  rotation: () => { x: number; y: number; z: number; w: number }
}

type StampMount = {
  body: SurfaceBody | null
  localX: number
  localY: number
  localZ: number
  yaw: number
}

const stampQuat = new Quaternion()
const stampVec = new Vector3()

const suspension = {
  offset: 0,
  velocity: 0,
  pitch: 0,
  pitchVelocity: 0,
}

const bodyPose = {
  squat: 0,
  squatVelocity: 0,
  pitch: 0,
  pitchVelocity: 0,
}

function makeShadowMap() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return new CanvasTexture(canvas)
  const gradient = context.createRadialGradient(64, 64, 6, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(12, 16, 20, 0.9)')
  gradient.addColorStop(0.38, 'rgba(12, 16, 20, 0.42)')
  gradient.addColorStop(0.74, 'rgba(12, 16, 20, 0.1)')
  gradient.addColorStop(1, 'rgba(12, 16, 20, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  const texture = new CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

const shadowMap = makeShadowMap()

function ShadowPatch({
  position = [0, 0, 0],
  width,
  depth,
  opacity,
}: {
  position?: [number, number, number]
  width: number
  depth: number
  opacity: number
}) {
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[width, depth, 1]}
      userData={{ baseOpacity: opacity }}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={shadowMap} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

function makeTreadGeometry() {
  const positions: number[] = []
  const indices: number[] = []
  const bars = [-0.12, -0.04, 0.04, 0.12]
  bars.forEach((x, bar) => {
    const x0 = x - 0.014
    const x1 = x + 0.014
    const y0 = -0.1
    const y1 = 0.1
    const vertex = bar * 4
    positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0)
    indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const treadGeometry = makeTreadGeometry()

type StampKind = 'tread' | 'boot' | 'pad'

function makeFootGeometry(parts: Array<[number, number, number, number]>) {
  const positions: number[] = []
  const indices: number[] = []
  parts.forEach(([x0, x1, y0, y1], part) => {
    const vertex = part * 4
    positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0)
    indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const bootGeometry = makeFootGeometry([
  [-0.02, 0.1, -0.04, 0.04],
  [0.1, 0.16, -0.028, 0.028],
])
const padGeometry = makeFootGeometry([[-0.07, 0.07, -0.05, 0.05]])
const footPoint = new Vector3()

function TrackMarks({ stamps }: { stamps: RefObject<Array<Group | null>> }) {
  return (
    <group>
      {Array.from({ length: STAMP_COUNT }, (_, index) => (
        <group
          key={index}
          ref={(node) => {
            stamps.current[index] = node
          }}
          visible={false}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={treadGeometry}>
            <meshToonMaterial
              color="#3a3228"
              gradientMap={toonGradient}
              transparent
              opacity={0.62}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const ENGINES: Array<[number, number, number]> = [
  [-0.1, -0.34, 0.12],
  [-0.1, -0.34, -0.12],
  [0.06, -0.34, 0],
]

function Thrusters() {
  return (
    <group>
      {ENGINES.map((position) => (
        <group key={position.join(',')} position={position}>
          <ToonMesh position={[0, 0.06, 0]} color={JOINT} outline={1.4}>
            <cylinderGeometry args={[0.04, 0.055, 0.07, 8]} />
          </ToonMesh>
          <ToonMesh position={[0, 0.01, 0]} rotation={[Math.PI, 0, 0]} color="#1a1e24" outline={1.3}>
            <coneGeometry args={[0.07, 0.08, 8]} />
          </ToonMesh>
        </group>
      ))}
    </group>
  )
}

const PLUME_HEIGHT = 1.25

const plumeGeometry = new CylinderGeometry(0.042, 0.2, PLUME_HEIGHT, 16, 22, true)
plumeGeometry.translate(0, -PLUME_HEIGHT / 2, 0)

const plumeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uHeight;
  varying float vAlong;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vUv = uv;
    float along = clamp(-position.y / uHeight, 0.0, 1.0);
    float n = noise(vec2(uv.x * 5.0 + uSeed, along * 8.0 - uTime * 4.6));
    vec3 pos = position;
    vec2 dir = pos.xz;
    float len = length(dir);
    if (len > 0.0001) {
      pos.xz += (dir / len) * (n - 0.4) * 0.07 * smoothstep(0.0, 0.22, along);
    }
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vAlong = along;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const plumeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uHaze;
  uniform float uBlue;
  varying float vAlong;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    float along = vAlong;
    float n = noise(vec2(vUv.x * 7.0 + uSeed, along * 11.0 - uTime * 8.0));
    float n2 = noise(vec2(along * 3.0 - uTime * 2.4, vUv.x * 2.0 + uSeed));
    float facing = pow(abs(dot(normalize(vNormal), normalize(vView))), 0.8);
    float body = clamp(facing * (1.0 - along * 0.28) + (n - 0.5) * 0.28, 0.0, 1.0);
    float throat = smoothstep(0.28, 0.02, along) * facing;
    vec3 hot = vec3(1.0, 0.96, 0.88);
    vec3 yellow = vec3(1.0, 0.62, 0.08);
    vec3 orange = vec3(0.92, 0.24, 0.02);
    vec3 red = vec3(0.45, 0.05, 0.0);
    vec3 col = mix(red, orange, smoothstep(0.08, 0.38, body));
    col = mix(col, yellow, smoothstep(0.34, 0.78, body));
    col = mix(col, hot, throat * smoothstep(0.55, 0.95, body));
    float diamond = pow(max(sin(along * 24.0 - uTime * 10.0 + n2 * 1.4), 0.0), 14.0);
    col += vec3(0.35, 0.55, 0.85) * diamond * facing * exp(-along * 4.0) * (1.0 - uHaze);
    float alpha = smoothstep(0.05, 0.42, facing + (n - 0.5) * 0.35);
    alpha *= smoothstep(1.0, 0.62, along + (n2 - 0.5) * 0.18);
    alpha *= smoothstep(0.0, 0.04, along);
    alpha *= mix(0.82, 0.28, uHaze);
    if (uHaze > 0.5) col = mix(red, orange, smoothstep(0.1, 0.6, body));
    col = mix(col, vec3(0.55, 0.78, 1.0), uBlue * (0.28 + (1.0 - along) * 0.2));
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function usePlumeMaterial(seed: number, haze: number) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: seed },
          uHaze: { value: haze },
          uBlue: { value: 0 },
          uHeight: { value: PLUME_HEIGHT },
        },
        vertexShader: plumeVertex,
        fragmentShader: plumeFragment,
      }),
    [seed, haze],
  )
  const shader = useRef(material)
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => {
    shader.current.uniforms.uTime.value = clock.elapsedTime
    shader.current.uniforms.uBlue.value = exhaust.boost
  })
  return material
}

const smokeGeometry = new SphereGeometry(1, 16, 12)

const SMOKE_PUFFS: Array<[number, number, number, number]> = [
  [0.02, 0.14, 0, 0.38],
  [0.3, 0.02, 0.2, 0.3],
  [-0.32, 0.0, -0.16, 0.32],
  [0.06, -0.08, -0.26, 0.28],
  [-0.14, 0.08, 0.26, 0.28],
]

const exhaust = { fade: 0, swirl: 0, boost: 0 }

const smokeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uSwirl;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying float vNoise;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float n = noise(position.xy * 2.1 + uSeed + vec2(uTime * 0.18, -uTime * 0.12));
    float ang = uSwirl * (0.7 + position.y * 0.45) + n * uSwirl * 0.6;
    float s = sin(ang);
    float c = cos(ang);
    vec3 pos = position;
    pos.xz = mat2(c, -s, s, c) * pos.xz;
    pos += normal * ((n - 0.45) * 0.12 + uSwirl * 0.08);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - world.xyz;
    vNoise = n;
    vPos = pos;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const smokeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uFade;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying float vNoise;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float n2 = noise(vPos.yz * 3.2 + uSeed - vec2(uTime * 0.2, uTime * 0.08));
    float clump = smoothstep(0.34, 0.78, vNoise * 0.55 + n2 * 0.45);
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vView);
    float ndl = clamp(dot(N, normalize(vec3(0.4, 0.86, 0.28))), 0.0, 1.0);
    float facing = pow(abs(dot(N, V)), 0.7);
    float fres = pow(1.0 - abs(dot(N, V)), 1.8);
    float alpha = facing * (0.18 + clump * 0.42) * (1.0 - fres * 0.55);
    alpha *= uFade;
    vec3 col = mix(vec3(0.04, 0.04, 0.045), vec3(0.28, 0.27, 0.25), ndl);
    col = mix(col, vec3(0.16, 0.15, 0.14), n2 * 0.35);
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function Smoke({
  position,
  scale,
  seed,
}: {
  position: [number, number, number]
  scale: number
  seed: number
}) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: seed },
          uFade: { value: 0 },
          uSwirl: { value: 0 },
        },
        vertexShader: smokeVertex,
        fragmentShader: smokeFragment,
      }),
    [seed],
  )
  const shader = useRef(material)
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => {
    const mat = shader.current
    mat.uniforms.uTime.value = clock.elapsedTime
    mat.uniforms.uFade.value = exhaust.fade
    mat.uniforms.uSwirl.value = exhaust.swirl
  })
  return (
    <mesh
      geometry={smokeGeometry}
      material={material}
      position={position}
      scale={scale}
      frustumCulled={false}
    />
  )
}

function Plume({ position, seed }: { position: [number, number, number]; seed: number }) {
  const core = usePlumeMaterial(seed, 0)
  const haze = usePlumeMaterial(seed + 1.7, 1)
  return (
    <group position={position}>
      <mesh geometry={plumeGeometry} material={haze} scale={[1.65, 1.06, 1.65]} frustumCulled={false} />
      <mesh geometry={plumeGeometry} material={core} frustumCulled={false} />
    </group>
  )
}

const HULL = '#f3f6f8'
const PANEL = '#d5dee6'
const EDGE = '#b7c2cc'
const JOINT = '#3a4450'

function Chassis() {
  return (
    <group>
      <ToonMesh position={[0, -0.08, 0]} color={HULL}>
        <boxGeometry args={[0.7, 0.32, 0.42]} />
      </ToonMesh>
      <ToonMesh position={[0, -0.22, 0]} color={EDGE}>
        <boxGeometry args={[0.76, 0.07, 0.48]} />
      </ToonMesh>
      <ToonMesh position={[0.34, -0.04, 0]} color={PANEL}>
        <boxGeometry args={[0.06, 0.2, 0.28]} />
      </ToonMesh>
      {[-0.08, 0, 0.08].map((z) => (
        <ToonMesh key={z} position={[0.38, -0.04, z]} color="#2a3138" outline={1.4}>
          <boxGeometry args={[0.015, 0.1, 0.03]} />
        </ToonMesh>
      ))}
      {[-0.08, 0.08].map((z) => (
        <ToonMesh key={`bolt-${z}`} position={[0.3, 0.06, z]} rotation={[Math.PI / 2, 0, 0]} color={JOINT} outline={1.2}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 6]} />
        </ToonMesh>
      ))}
      <ToonMesh position={[0.28, 0.08, 0]} color="#141820" emissive="#ffb020" emissiveIntensity={0.85} outline={1.4}>
        <boxGeometry args={[0.028, 0.028, 0.028]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.09, 0]} color="#e7eef3">
        <boxGeometry args={[0.48, 0.035, 0.26]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.11, 0]} color={EDGE} outline={1.3}>
        <boxGeometry args={[0.5, 0.012, 0.018]} />
      </ToonMesh>
      <ToonMesh position={[-0.28, -0.02, 0]} color={PANEL}>
        <boxGeometry args={[0.2, 0.24, 0.3]} />
      </ToonMesh>
      <ToonMesh position={[-0.39, -0.02, 0.08]} color="#1a1e24" emissive="#ff7a32" emissiveIntensity={0.6} outline={1.5}>
        <cylinderGeometry args={[0.04, 0.05, 0.07, 8]} />
      </ToonMesh>
      <ToonMesh position={[-0.39, -0.02, -0.08]} color="#1a1e24" emissive="#ff7a32" emissiveIntensity={0.6} outline={1.5}>
        <cylinderGeometry args={[0.04, 0.05, 0.07, 8]} />
      </ToonMesh>
      <ToonMesh position={[0.04, -0.16, 0.16]} rotation={[0, 0, Math.PI / 2]} color="#8d97a2" outline={1.3}>
        <cylinderGeometry args={[0.012, 0.012, 0.36, 6]} />
      </ToonMesh>
    </group>
  )
}

function Head() {
  return (
    <group position={[0.06, 0.42, 0]}>
      <ToonMesh position={[0, -0.12, 0]} color={EDGE}>
        <cylinderGeometry args={[0.05, 0.07, 0.12, 8]} />
      </ToonMesh>
      <ToonMesh color={HULL}>
        <boxGeometry args={[0.34, 0.22, 0.36]} />
      </ToonMesh>
      <ToonMesh position={[-0.185, 0.01, 0]} color="#062028" emissive="#3de7ff" emissiveIntensity={1.15} outline={1.6}>
        <boxGeometry args={[0.03, 0.08, 0.22]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.125, 0]} color="#062028" emissive="#3de7ff" emissiveIntensity={0.7} outline={1.4}>
        <boxGeometry args={[0.18, 0.025, 0.08]} />
      </ToonMesh>
      <ToonMesh position={[0.185, 0.02, 0]} color={PANEL} outline={1.5}>
        <boxGeometry args={[0.02, 0.06, 0.16]} />
      </ToonMesh>
      <ToonMesh position={[0.12, 0.08, 0.16]} color={EDGE} outline={1.4}>
        <boxGeometry args={[0.08, 0.05, 0.05]} />
      </ToonMesh>
      <ToonMesh position={[0.12, 0.08, -0.16]} color={EDGE} outline={1.4}>
        <boxGeometry args={[0.08, 0.05, 0.05]} />
      </ToonMesh>
      <ToonMesh position={[0, 0.14, 0]} color={PANEL}>
        <boxGeometry args={[0.22, 0.03, 0.16]} />
      </ToonMesh>
      <ToonMesh position={[-0.02, 0.28, 0]} color="#e8eef2" outline={1.5}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
      </ToonMesh>
      <ToonMesh position={[-0.02, 0.4, 0]} color="#141820" emissive="#ffb020" emissiveIntensity={0.7} outline={1.4}>
        <sphereGeometry args={[0.035, 8, 8]} />
      </ToonMesh>
    </group>
  )
}

function Arm({ side, arm }: { side: 1 | -1; arm: RefObject<Group | null> }) {
  const z = 0.24 * side
  return (
    <group position={[0.06, 0.06, z]}>
      <ToonMesh color={JOINT} outline={1.6}>
        <sphereGeometry args={[0.055, 10, 8]} />
      </ToonMesh>
      <group ref={arm}>
        <ToonMesh position={[0, -0.1, 0]} color={HULL}>
          <cylinderGeometry args={[0.03, 0.034, 0.14, 8]} />
        </ToonMesh>
        <ToonMesh position={[0, -0.17, 0]} color={JOINT} outline={1.4}>
          <sphereGeometry args={[0.038, 8, 8]} />
        </ToonMesh>
        <ToonMesh position={[0.02, -0.26, 0]} color={PANEL}>
          <cylinderGeometry args={[0.024, 0.03, 0.14, 8]} />
        </ToonMesh>
        <ToonMesh position={[0.04, -0.34, 0.018 * side]} rotation={[0.45 * side, 0, 0]} color={JOINT} outline={1.3}>
          <boxGeometry args={[0.07, 0.018, 0.03]} />
        </ToonMesh>
        <ToonMesh position={[0.04, -0.34, -0.018 * side]} rotation={[-0.45 * side, 0, 0]} color={JOINT} outline={1.3}>
          <boxGeometry args={[0.07, 0.018, 0.03]} />
        </ToonMesh>
      </group>
    </group>
  )
}

const WHEELS = [
  { x: -0.22, y: -0.54, r: 0.13 },
  { x: 0.22, y: -0.54, r: 0.13 },
  { x: 0, y: -0.3, r: 0.082 },
]

function buildTrackPath() {
  const cx = WHEELS.reduce((sum, wheel) => sum + wheel.x, 0) / WHEELS.length
  const cy = WHEELS.reduce((sum, wheel) => sum + wheel.y, 0) / WHEELS.length
  const ordered = [...WHEELS].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx),
  )
  const count = ordered.length
  const links = ordered.map((wheel, index) => {
    const next = ordered[(index + 1) % count]
    const other = ordered[(index + 2) % count]
    const dx = next.x - wheel.x
    const dy = next.y - wheel.y
    const dist = Math.hypot(dx, dy)
    const base = Math.atan2(dy, dx)
    const theta = Math.acos(Math.min(1, Math.max(-1, (wheel.r - next.r) / dist)))
    let best = 0
    let bestScore = -1
    for (const angle of [base + theta, base - theta]) {
      const mx = (wheel.x + Math.cos(angle) * wheel.r + next.x + Math.cos(angle) * next.r) / 2
      const my = (wheel.y + Math.sin(angle) * wheel.r + next.y + Math.sin(angle) * next.r) / 2
      const score = Math.hypot(mx - other.x, my - other.y)
      if (score > bestScore) {
        bestScore = score
        best = angle
      }
    }
    return best
  })
  const rough: Array<{ x: number; y: number }> = []
  for (let index = 0; index < count; index += 1) {
    const wheel = ordered[index]
    const arrive = links[(index - 1 + count) % count]
    const leave = links[index]
    let sweep = leave - arrive
    while (sweep > Math.PI) sweep -= Math.PI * 2
    while (sweep < -Math.PI) sweep += Math.PI * 2
    const steps = Math.max(5, Math.ceil(Math.abs(sweep) / 0.32))
    for (let step = 0; step < steps; step += 1) {
      const angle = arrive + sweep * (step / steps)
      rough.push({
        x: wheel.x + Math.cos(angle) * wheel.r,
        y: wheel.y + Math.sin(angle) * wheel.r,
      })
    }
  }
  const samples: Array<{ x: number; y: number }> = []
  for (let index = 0; index < rough.length; index += 1) {
    const a = rough[index]
    const b = rough[(index + 1) % rough.length]
    const span = Math.hypot(b.x - a.x, b.y - a.y)
    const pieces = Math.max(1, Math.ceil(span / 0.08))
    for (let piece = 0; piece < pieces; piece += 1) {
      const t = piece / pieces
      samples.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    }
  }
  return samples
}

const TRACK_SAMPLES = buildTrackPath()

const TRACK_LENS = TRACK_SAMPLES.map((point, index) => {
  const next = TRACK_SAMPLES[(index + 1) % TRACK_SAMPLES.length]
  return Math.hypot(next.x - point.x, next.y - point.y)
})

const TRACK_TOTAL = TRACK_LENS.reduce((sum, len) => sum + len, 0)

function trackPoint(t: number) {
  let d = (((t % 1) + 1) % 1) * TRACK_TOTAL
  for (let index = 0; index < TRACK_SAMPLES.length; index += 1) {
    const len = TRACK_LENS[index]
    const a = TRACK_SAMPLES[index]
    const b = TRACK_SAMPLES[(index + 1) % TRACK_SAMPLES.length]
    if (d <= len || index === TRACK_SAMPLES.length - 1) {
      const p = Math.min(d / len, 1)
      const tx = b.x - a.x
      const ty = b.y - a.y
      const span = Math.hypot(tx, ty) || 1
      return {
        x: a.x + tx * p + (ty / span) * 0.03,
        y: a.y + ty * p - (tx / span) * 0.03,
        rot: Math.atan2(ty, tx),
      }
    }
    d -= len
  }
  return { x: 0, y: -0.66, rot: 0 }
}

function makeBeltGeometry() {
  const halfWidth = 0.095
  const halfThick = 0.016
  const count = TRACK_SAMPLES.length
  const positions: number[] = []
  const indices: number[] = []
  const outward = (index: number) => {
    const prev = TRACK_SAMPLES[(index - 1 + count) % count]
    const next = TRACK_SAMPLES[(index + 1) % count]
    let tx = next.x - prev.x
    let ty = next.y - prev.y
    const span = Math.hypot(tx, ty) || 1
    tx /= span
    ty /= span
    return { nx: ty, ny: -tx }
  }
  for (let index = 0; index < count; index += 1) {
    const point = TRACK_SAMPLES[index]
    const { nx, ny } = outward(index)
    const ox = point.x + nx * halfThick
    const oy = point.y + ny * halfThick
    const ix = point.x - nx * halfThick
    const iy = point.y - ny * halfThick
    positions.push(ox, oy, halfWidth, ox, oy, -halfWidth, ix, iy, halfWidth, ix, iy, -halfWidth)
  }
  const quad = (a: number, b: number, c: number, d: number) => {
    indices.push(a, b, c, b, d, c)
  }
  for (let index = 0; index < count; index += 1) {
    const a = index * 4
    const b = ((index + 1) % count) * 4
    quad(a, a + 1, b, b + 1)
    quad(a + 3, a + 2, b + 3, b + 2)
    quad(a + 2, a, b + 2, b)
    quad(a + 1, a + 3, b + 1, b + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const beltGeometry = makeBeltGeometry()

function placeCleats(group: Group | null, phase: number) {
  if (!group) return
  const count = group.children.length
  for (let i = 0; i < count; i += 1) {
    const point = trackPoint(i / count + phase)
    const cleat = group.children[i]
    cleat.position.set(point.x, point.y, 0)
    cleat.rotation.z = point.rot
  }
}

function Track({ side }: { side: 1 | -1 }) {
  const rig = useRef<Group>(null)
  const hubs = useRef<Array<Group | null>>([])
  const cleatGroup = useRef<Group>(null)
  const phase = useRef(0)
  const z = side * 0.5

  useFrame((_, dt) => {
    const body = robotBodyRef.current
    const frame = Math.min(dt, 0.05)
    const spin = body ? body.linvel().x * frame * 3.2 : 0
    for (const hub of hubs.current) {
      if (hub) hub.rotation.y += spin
    }
    phase.current = (phase.current + spin * 0.05) % 1
    placeCleats(cleatGroup.current, phase.current)
    if (rig.current) {
      rig.current.position.y = -suspension.offset
      rig.current.rotation.z = suspension.pitch
    }
  })

  return (
    <group ref={rig}>
      <ToonMesh geometry={beltGeometry} position={[0, 0, z]} color="#2a3138" outline={1.5} side={2} />
      {WHEELS.map((wheel, index) => {
        const radius = wheel.r - 0.02
        return (
          <group key={wheel.x} position={[wheel.x, wheel.y, z]} rotation={[Math.PI / 2, 0, 0]}>
            <ToonMesh color={EDGE} outline={1.3}>
              <cylinderGeometry args={[0.028, 0.028, 0.16, 6]} />
            </ToonMesh>
            <group ref={(node) => { hubs.current[index] = node }}>
              <ToonMesh color="#2c333b" outline={1.4}>
                <cylinderGeometry args={[radius, radius, 0.14, 14]} />
              </ToonMesh>
              <ToonMesh color={HULL} outline={1.2}>
                <cylinderGeometry args={[radius * 0.42, radius * 0.42, 0.16, 8]} />
              </ToonMesh>
              <ToonMesh color={PANEL} outline={1.1}>
                <boxGeometry args={[radius * 1.55, 0.012, 0.12]} />
              </ToonMesh>
              <ToonMesh rotation={[0, Math.PI / 2, 0]} color={PANEL} outline={1.1}>
                <boxGeometry args={[radius * 1.55, 0.012, 0.12]} />
              </ToonMesh>
            </group>
          </group>
        )
      })}
      <ToonMesh position={[-0.22, -0.36, z * 0.62]} color={PANEL} outline={1.3}>
        <boxGeometry args={[0.035, 0.16, 0.03]} />
      </ToonMesh>
      <ToonMesh position={[0.22, -0.36, z * 0.62]} color={PANEL} outline={1.3}>
        <boxGeometry args={[0.035, 0.16, 0.03]} />
      </ToonMesh>
      <ToonMesh position={[0, -0.14, z]} color={HULL} outline={1.5}>
        <boxGeometry args={[0.62, 0.035, 0.24]} />
      </ToonMesh>
      <group ref={cleatGroup} position={[0, 0, z]}>
        {Array.from({ length: 14 }, (_, index) => (
          <ToonMesh key={index} color="#1c2228" outline={1.1}>
            <boxGeometry args={[0.07, 0.02, 0.16]} />
          </ToonMesh>
        ))}
      </group>
    </group>
  )
}
