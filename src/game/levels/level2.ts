import type { LevelData } from './types'

/**
 * Level 2 je užší a zahýbá doprava, kolem dokola je voda.
 * Start → schod → římsa → delší mezera → roh → úzký krček
 * → pohyblivá plošina podél +Z → cíl.
 */
export const level2: LevelData = {
  id: 'level-2',
  spawn: [0, 2.2, 0],
  fallY: -1.15,
  platforms: [
    {
      id: 'start',
      position: [0, 0, 0],
      size: [8, 1, 4.6],
      color: '#8d949e',
    },
    {
      id: 'step',
      position: [4.5, 0.55, 0],
      size: [2.2, 2.1, 3.6],
      color: '#c47a3a',
    },
    {
      id: 'ledge',
      position: [7.9, 1.1, 0],
      size: [4.6, 1, 3.2],
      color: '#5e7f96',
    },
    {
      id: 'landing',
      position: [16.6, 1.1, 1.1],
      size: [4, 1, 4],
      color: '#8d949e',
    },
    {
      id: 'bend',
      position: [18.3, 1.1, 4.1],
      size: [3.8, 1, 4.4],
      color: '#7d6b8f',
    },
    {
      id: 'neck',
      position: [19.2, 1.1, 8.4],
      size: [2.5, 1, 5.4],
      color: '#4e5968',
    },
    {
      id: 'finish',
      position: [19.2, 1.1, 20],
      size: [3.2, 1, 4.4],
      color: '#c4a15a',
    },
  ],
  movingPlatforms: [
    {
      id: 'mover',
      position: [19.2, 1.32, 14.4],
      size: [2.6, 0.56, 3],
      color: '#c45a48',
      axis: 'z',
      amplitude: 1.65,
      speed: 1.4,
    },
  ],
  stars: [
    { id: 'star-gap-2', position: [12.4, 3.2, 0.4] },
    { id: 'star-bend-2', position: [18.3, 2.6, 4.1] },
    { id: 'star-move-2', position: [19.2, 2.9, 14.4] },
  ],
  goal: { position: [19.2, 1.6, 21.3], yaw: Math.PI / 2 },
  water: { center: [10, 12], size: [70, 72] },
}
