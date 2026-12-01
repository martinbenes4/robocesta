import type { RapierRigidBody } from '@react-three/rapier'

export const robotBodyRef: { current: RapierRigidBody | null } = {
  current: null,
}
