import { create } from 'zustand'
import { CAMERA_PITCH, CAMERA_PITCH_MAX, CAMERA_PITCH_MIN } from '../game/cameraRig'
import { levelAt, levels } from '../game/levels'

export type LevelStatus = 'playing' | 'won'

type Axes = { x: number; y: number }

export type RobotKind = 'tank' | 'human' | 'spider'
export type Activity = 'picker' | 'platform' | 'maze'

type GameState = {
  stars: number
  totalStars: number
  level: number
  status: LevelStatus
  robot: RobotKind | null
  activity: Activity
  collected: Record<string, boolean>
  superLeft: number
  restartToken: number
  joystick: Axes
  keyboard: Axes
  jumpTouch: boolean
  jumpKey: boolean
  superTouch: boolean
  superKey: boolean
  cameraYaw: number
  cameraPitch: number
  collectStar: (id: string) => void
  reachGoal: () => void
  nextLevel: () => void
  selectLevel: (level: number) => void
  restart: () => void
  chooseRobot: (robot: RobotKind) => void
  changeRobot: () => void
  openMaze: () => void
  backToPicker: () => void
  setJoystick: (x: number, y: number) => void
  setKeyboard: (x: number, y: number) => void
  setJumpTouch: (held: boolean) => void
  setJumpKey: (held: boolean) => void
  setSuperTouch: (held: boolean) => void
  setSuperKey: (held: boolean) => void
  spendSuper: () => void
  orbitCamera: (yawDelta: number, pitchDelta: number) => void
}

export const useGameStore = create<GameState>((set) => ({
  stars: 0,
  totalStars: levels[0].stars.length,
  level: 1,
  status: 'playing',
  robot: null,
  activity: 'picker',
  collected: {},
  superLeft: 0,
  restartToken: 0,
  joystick: { x: 0, y: 0 },
  keyboard: { x: 0, y: 0 },
  jumpTouch: false,
  jumpKey: false,
  superTouch: false,
  superKey: false,
  cameraYaw: 0,
  cameraPitch: CAMERA_PITCH,
  collectStar: (id) =>
    set((state) => {
      if (state.status !== 'playing' || state.collected[id]) return state
      if (!levelAt(state.level).stars.some((star) => star.id === id)) return state
      return {
        collected: { ...state.collected, [id]: true },
        stars: state.stars + 1,
        superLeft: state.superLeft + 1,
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
        cameraYaw: 0,
        cameraPitch: CAMERA_PITCH,
      }
    }),
  selectLevel: (level) =>
    set((state) => {
      if (level < 1 || level > levels.length) return state
      return {
        level,
        stars: 0,
        collected: {},
        status: 'playing',
        totalStars: levelAt(level).stars.length,
        restartToken: state.restartToken + 1,
        cameraYaw: 0,
        cameraPitch: CAMERA_PITCH,
      }
    }),
  restart: () =>
    set((state) => ({
      stars: 0,
      collected: {},
      status: 'playing',
      totalStars: levelAt(state.level).stars.length,
      restartToken: state.restartToken + 1,
      cameraYaw: 0,
      cameraPitch: CAMERA_PITCH,
    })),
  chooseRobot: (robot) => set({ robot, activity: 'platform' }),
  changeRobot: () => set({ robot: null, activity: 'picker' }),
  openMaze: () => set({ activity: 'maze' }),
  backToPicker: () => set({ robot: null, activity: 'picker' }),
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  setKeyboard: (x, y) => set({ keyboard: { x, y } }),
  setJumpTouch: (held) => set({ jumpTouch: held }),
  setJumpKey: (held) => set({ jumpKey: held }),
  setSuperTouch: (held) => set({ superTouch: held }),
  setSuperKey: (held) => set({ superKey: held }),
  spendSuper: () => set((state) => (state.superLeft > 0 ? { superLeft: state.superLeft - 1 } : state)),
  orbitCamera: (yawDelta, pitchDelta) =>
    set((state) => ({
      cameraYaw: state.cameraYaw + yawDelta,
      cameraPitch: Math.min(CAMERA_PITCH_MAX, Math.max(CAMERA_PITCH_MIN, state.cameraPitch + pitchDelta)),
    })),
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
