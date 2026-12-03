import type { LevelData } from './types'

/**
 * Level 2 je užší a zahýbá doprava. Desky se jen dotýkají hranou.
 * Start → schod → římsa → mezera → roh do +Z → úzký krček
 * → pohyblivá plošina v mezeře → cíl. Kolem je voda.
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
      position: [5.1, 0.55, 0],
      size: [2.2, 2.1, 3.6],
      color: '#c47a3a',
    },
    {
      id: 'ledge',
      position: [8.5, 1.1, 0],
      size: [4.6, 1, 3.2],
      color: '#5e7f96',
    },
    {
      id: 'landing',
      position: [17.2, 1.1, 0],
      size: [4, 1, 4],
      color: '#8d949e',
    },
    {
      id: 'bend',
      position: [17.3, 1.1, 4.2],
      size: [3.8, 1, 4.4],
      color: '#7d6b8f',
    },
    {
      id: 'neck',
      position: [17.3, 1.1, 9.1],
      size: [2.5, 1, 5.4],
      color: '#4e5968',
    },
    {
      id: 'finish',
      position: [17.3, 1.1, 20.6],
      size: [3.2, 1, 4.4],
      color: '#c4a15a',
    },
  ],
  movingPlatforms: [
    {
      id: 'mover',
      position: [17.3, 1.32, 15.1],
      size: [2.6, 0.56, 3],
      color: '#c45a48',
      axis: 'z',
      amplitude: 1.65,
      speed: 1.4,
    },
  ],
  stars: [
    { id: 'star-gap-2', position: [13, 3.2, 0] },
    { id: 'star-bend-2', position: [17.3, 2.6, 4.2] },
    { id: 'star-move-2', position: [17.3, 2.9, 15.1] },
  ],
  goal: { position: [17.3, 1.6, 22], yaw: Math.PI / 2 },
  water: { center: [10, 12], size: [70, 72] },
}
