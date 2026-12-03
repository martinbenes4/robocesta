import { level3, level4, level5, level6, level7, level8, level9, level10 } from './later'
import { level1 } from './level1'
import { level2 } from './level2'

export const levels = [level1, level2, level3, level4, level5, level6, level7, level8, level9, level10]

export function levelAt(level: number) {
  return levels[level - 1] ?? level1
}
