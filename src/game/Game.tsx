import { Physics } from '@react-three/rapier'
import { FollowCamera } from './FollowCamera'
import { Level } from './Level'
import { Robot } from './entities/Robot'
import { useGameStore } from '../store/useGameStore'

export function Game() {
  const restartToken = useGameStore((state) => state.restartToken)

  return (
    <>
      <color attach="background" args={['#8ec8ff']} />
      <fog attach="fog" args={['#8ec8ff', 32, 78]} />
      <hemisphereLight args={['#e7f4ff', '#6f9a5a', 0.85]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[12, 18, 8]} intensity={1.55} color="#fff4d6" />
      <directionalLight position={[-8, 7, -6]} intensity={0.4} color="#9fd0ff" />
      <Physics key={restartToken} gravity={[0, -28, 0]} timeStep="vary">
        <Level />
        <Robot />
      </Physics>
      <FollowCamera />
    </>
  )
}
