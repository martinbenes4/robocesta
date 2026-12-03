import { create } from 'zustand'
import { levelAt, levels } from '../game/levels'

export type LevelStatus = 'playing' | 'won'

type Axes = { x: number; y: number }

type GameState = {
  stars: number
  totalStars: number
  level: number
  status: LevelStatus
  collected: Record<string, boolean>
  restartToken: number
  joystick: Axes
  keyboard: Axes
  jumpTouch: boolean
  jumpKey: boolean
  collectStar: (id: string) => void
  reachGoal: () => void
  nextLevel: () => void
  restart: () => void
  setJoystick: (x: number, y: number) => void
  setKeyboard: (x: number, y: number) => void
  setJumpTouch: (held: boolean) => void
  setJumpKey: (held: boolean) => void
}

export const useGameStore = create<GameState>((set) => ({
  stars: 0,
  totalStars: levels[0].stars.length,
  level: 1,
  status: 'playing',
  collected: {},
  restartToken: 0,
  joystick: { x: 0, y: 0 },
  keyboard: { x: 0, y: 0 },
  jumpTouch: false,
  jumpKey: false,
  collectStar: (id) =>
    set((state) => {
      if (state.status !== 'playing' || state.collected[id]) return state
      return {
        collected: { ...state.collected, [id]: true },
        stars: state.stars + 1,
      }
    }),
  reachGoal: () =>
    set((state) => (state.status === 'playing' ? { status: 'won' } : state)),
  nextLevel: () =>
    set((state) => {
      if (state.status !== 'won' || state.level >= levels.length) return state
      const level = state.level + 1
      return {
        level,
        stars: 0,
        collected: {},
        status: 'playing',
        totalStars: levelAt(level).stars.length,
        restartToken: state.restartToken + 1,
      }
    }),
  restart: () =>
    set((state) => ({
      stars: 0,
      collected: {},
      status: 'playing',
      totalStars: levelAt(state.level).stars.length,
      restartToken: state.restartToken + 1,
    })),
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  setKeyboard: (x, y) => set({ keyboard: { x, y } }),
  setJumpTouch: (held) => set({ jumpTouch: held }),
  setJumpKey: (held) => set({ jumpKey: held }),
}))

export function readMoveAxes() {
  const { joystick, keyboard } = useGameStore.getState()
  let x = joystick.x + keyboard.x
  let y = joystick.y + keyboard.y
  const length = Math.hypot(x, y)
  if (length > 1) {
    x /= length
    y /= length
  }
  return { x, y }
}
