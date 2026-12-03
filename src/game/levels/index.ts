import { level1 } from './level1'
import { level2 } from './level2'

export const levels = [level1, level2]

export function levelAt(level: number) {
  return levels[level - 1] ?? level1
}
