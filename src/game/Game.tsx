import { Physics } from '@react-three/rapier'
import { FollowCamera } from './FollowCamera'
import { Level } from './Level'
import { Robot } from './entities/Robot'
import { useGameStore } from '../store/useGameStore'

export function Game() {
  const restartToken = useGameStore((state) => state.restartToken)

  return (
    <>
      <color attach="background" args={['#66788c']} />
      <fog attach="fog" args={['#66788c', 20, 62]} />
      <hemisphereLight args={['#c5d0dc', '#3a3e44', 0.42]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[8, 18, 6]} intensity={1.75} color="#f3efe4" />
      <directionalLight position={[-12, 8, -8]} intensity={0.48} color="#6e8aa3" />
      <Physics key={restartToken} gravity={[0, -28, 0]} timeStep="vary">
        <Level />
        <Robot />
      </Physics>
      <FollowCamera />
    </>
  )
}
