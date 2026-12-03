import type { LevelData } from './types'
import { course, goalAt, HIGH, lift, LOW, shuttle, slab } from './layout'

const steel = '#8d949e'
const step = '#c47a3a'
const blue = '#5e7f96'
const bend = '#7d6b8f'
const neck = '#4e5968'
const gold = '#c4a15a'
const mover = '#c45a48'
const liftColor = '#3d8f8a'
const upper = '#6e8f6a'

/** Level 3: delší skok a odbočka doleva přes rychlejší plošinu. */
export const level3: LevelData = course(
  'level-3',
  [
    slab('start', -4, 4, -2.2, 2.2, 0.5, steel),
    slab('step', 4, 6.2, -1.5, 1.5, LOW, step, 2.1),
    slab('ledge', 6.2, 10, -1.4, 1.4, LOW, blue),
    slab('landing', 15, 18.8, -1.7, 1.7, LOW, steel),
    slab('bend', 15.2, 18.6, -6.2, -1.7, LOW, bend),
    slab('neck', 16.1, 18, -11.2, -6.2, LOW, neck),
    slab('finish', 15.6, 18.8, -21.8, -17.4, LOW, gold),
  ],
  [shuttle('mover', 'z', -17.4, -11.2, 16.2, 17.9, LOW, mover, 1.35)],
  [
    { id: 'star-3a', position: [12.5, 3.2, 0] },
    { id: 'star-3b', position: [16.9, 2.6, -4] },
    { id: 'star-3c', position: [17.05, 2.75, -14.3] },
  ],
  goalAt(15.6, 18.8, -21.8, -17.4, LOW, 'z-'),
)

/** Level 4: cikcak, dva skoky a plošina na konci. */
export const level4: LevelData = course(
  'level-4',
  [
    slab('start', -4, 4, -2.2, 2.2, 0.5, steel),
    slab('step', 4, 6, -1.4, 1.4, LOW, step, 2.1),
    slab('ledge', 6, 9.4, -1.2, 1.2, LOW, blue),
    slab('landing', 14.6, 18.2, -1.5, 1.5, LOW, steel),
    slab('bend', 14.8, 18, 1.5, 6.4, LOW, bend),
    slab('island', 15.2, 17.4, 11.2, 14.8, LOW, neck),
    slab('arm', 17.4, 22, 11.4, 13.6, LOW, blue),
    slab('finish', 29, 33.4, 11.2, 14, LOW, gold),
  ],
  [shuttle('mover', 'x', 22, 29, 11.5, 13.5, LOW, mover, 1.3)],
  [
    { id: 'star-4a', position: [12, 3.2, 0] },
    { id: 'star-4b', position: [16.4, 2.6, 4] },
    { id: 'star-4c', position: [25.5, 2.75, 12.5] },
  ],
  goalAt(29, 33.4, 11.2, 14, LOW, 'x+'),
)

/** Level 5: úzké desky, plošina hned po startu a potom skok do strany. */
export const level5: LevelData = course(
  'level-5',
  [
    slab('start', -4, 4, -2, 2, 0.5, steel),
    slab('step', 4, 6.1, -1.2, 1.2, LOW, step, 2.1),
    slab('ledge', 6.1, 9, -1.1, 1.1, LOW, blue),
    slab('landing', 16.2, 19.4, -1.3, 1.3, LOW, steel),
    slab('bend', 16.4, 19.2, 1.3, 5.2, LOW, bend),
    slab('neck', 16.8, 18.6, 5.2, 9.6, LOW, neck),
    slab('finish', 16.6, 19, 14.4, 18.6, LOW, gold),
  ],
  [shuttle('mover', 'x', 9, 16.2, -1, 1, LOW, mover, 1.45)],
  [
    { id: 'star-5a', position: [12.6, 2.75, 0] },
    { id: 'star-5b', position: [17.7, 2.6, 7.4] },
    { id: 'star-5c', position: [17.8, 3.2, 12] },
  ],
  goalAt(16.6, 19, 14.4, 18.6, LOW, 'z+'),
)

/** Level 6: výtah vynese robota na druhé patro. */
export const level6: LevelData = course(
  'level-6',
  [
    slab('start', -4, 4, -2.2, 2.2, 0.5, steel),
    slab('step', 4, 6.2, -1.5, 1.5, LOW, step, 2.1),
    slab('ledge', 6.2, 10.4, -1.5, 1.5, LOW, blue),
    slab('pier', 14.8, 17.6, -1.7, 1.7, LOW, steel),
    slab('upper', 21.1, 26.2, -1.7, 1.7, HIGH, upper),
    slab('finish', 30.6, 35, -1.8, 1.8, HIGH, gold),
  ],
  [lift('elevator', 17.9, 20.8, -1.4, 1.4, LOW, HIGH, liftColor, 0.65)],
  [
    { id: 'star-6a', position: [12.6, 3.2, 0] },
    { id: 'star-6b', position: [19.35, 4, 0] },
    { id: 'star-6c', position: [28.4, 7.2, 0] },
  ],
  goalAt(30.6, 35, -1.8, 1.8, HIGH, 'x+'),
)

/** Level 7: po výtahu druhé patro zahýbá a má skok. */
export const level7: LevelData = course(
  'level-7',
  [
    slab('start', -4, 4, -2.2, 2.2, 0.5, steel),
    slab('step', 4, 6, -1.3, 1.3, LOW, step, 2.1),
    slab('ledge', 6, 9.6, -1.2, 1.2, LOW, blue),
    slab('pier', 14.4, 17.2, -1.6, 1.6, LOW, steel),
    slab('upper', 20.6, 24.8, -1.6, 1.6, HIGH, upper),
    slab('bend', 21, 24.4, 1.6, 6.2, HIGH, bend),
    slab('finish', 21.2, 24.2, 10.8, 15, HIGH, gold),
  ],
  [lift('elevator', 17.5, 20.3, -1.3, 1.3, LOW, HIGH, liftColor, 0.72)],
  [
    { id: 'star-7a', position: [12, 3.2, 0] },
    { id: 'star-7b', position: [22.7, 6.85, 4] },
    { id: 'star-7c', position: [22.7, 7.4, 8.5] },
  ],
  goalAt(21.2, 24.2, 10.8, 15, HIGH, 'z+'),
)

/** Level 8: dole plošina, nahoře úzká lávka se skokem. */
export const level8: LevelData = course(
  'level-8',
  [
    slab('start', -4, 4, -2, 2, 0.5, steel),
    slab('step', 4, 6, -1.2, 1.2, LOW, step, 2.1),
    slab('ledge', 6, 8.8, -1.1, 1.1, LOW, blue),
    slab('pier', 16, 18.6, -1.4, 1.4, LOW, steel),
    slab('upper', 21.8, 25.6, -1.1, 1.1, HIGH, upper),
    slab('finish', 30.4, 34.2, -1.3, 1.3, HIGH, gold),
  ],
  [
    shuttle('mover', 'x', 8.8, 16, -1, 1, LOW, mover, 1.4),
    lift('elevator', 18.9, 21.5, -1.2, 1.2, LOW, HIGH, liftColor, 0.78),
  ],
  [
    { id: 'star-8a', position: [12.4, 2.75, 0] },
    { id: 'star-8b', position: [23.7, 6.85, 0] },
    { id: 'star-8c', position: [28, 7.4, 0] },
  ],
  goalAt(30.4, 34.2, -1.3, 1.3, HIGH, 'x+'),
)

/** Level 9: dolní patro odbočí k výtahu, nahoře je plošina. */
export const level9: LevelData = course(
  'level-9',
  [
    slab('start', -4, 4, -2, 2, 0.5, steel),
    slab('step', 4, 6.1, -1.3, 1.3, LOW, step, 2.1),
    slab('ledge', 6.1, 9.4, -1.2, 1.2, LOW, blue),
    slab('bend', 6.4, 9.2, 1.2, 6.4, LOW, bend),
    slab('pier', 6.6, 9, 6.4, 9.4, LOW, steel),
    slab('upper', 6.6, 9, 12.6, 16.8, HIGH, upper),
    slab('finish', 6.5, 9.2, 23.6, 27.8, HIGH, gold),
  ],
  [
    lift('elevator', 6.7, 8.9, 9.7, 12.3, LOW, HIGH, liftColor, 0.8),
    shuttle('mover', 'z', 16.8, 23.6, 6.9, 8.7, HIGH, mover, 1.35),
  ],
  [
    { id: 'star-9a', position: [7.8, 2.6, 3.8] },
    { id: 'star-9b', position: [7.8, 4.1, 11] },
    { id: 'star-9c', position: [7.8, 6.95, 20.2] },
  ],
  goalAt(6.5, 9.2, 23.6, 27.8, HIGH, 'z+'),
)

/** Level 10: úzká trať, dva skoky, výtah a nahoře plošina do zatáčky. */
export const level10: LevelData = course(
  'level-10',
  [
    slab('start', -4, 4, -1.8, 1.8, 0.5, steel),
    slab('step', 4, 5.8, -1.1, 1.1, LOW, step, 2.1),
    slab('ledge', 5.8, 8.4, -1, 1, LOW, blue),
    slab('landing', 13.6, 16.4, -1.2, 1.2, LOW, steel),
    slab('bend', 13.8, 16.2, -5.6, -1.2, LOW, bend),
    slab('pier', 14, 16, -14.8, -10.4, LOW, neck),
    slab('upper', 14.1, 16.1, -21.6, -17.8, 6.4, upper),
    slab('arm', 16.1, 20.4, -21.2, -19.2, 6.4, blue),
    slab('finish', 27.4, 31.2, -21.4, -19, 6.4, gold),
  ],
  [
    lift('elevator', 14.1, 15.9, -17.5, -15.1, LOW, 6.4, liftColor, 0.85),
    shuttle('mover', 'x', 20.4, 27.4, -21.1, -19.3, 6.4, mover, 1.5),
  ],
  [
    { id: 'star-10a', position: [11, 3.2, 0] },
    { id: 'star-10b', position: [15, 4.2, -16.3] },
    { id: 'star-10c', position: [23.9, 7.55, -20.2] },
  ],
  goalAt(27.4, 31.2, -21.4, -19, 6.4, 'x+'),
)
