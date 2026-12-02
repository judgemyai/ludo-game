export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export const PLAYER_COLORS_CLOCKWISE: readonly PlayerColor[] = [
  'red',
  'green',
  'yellow',
  'blue',
] as const;

export const COLOR_PALETTE: Record<
  PlayerColor,
  {
    name: string;
    hex: string;
    mutedBg: string;
    border: string;
    darkText: boolean;
  }
> = {
  red: {
    name: 'Red',
    hex: '#E5484D',
    mutedBg: 'rgba(229, 72, 77, 0.18)',
    border: 'rgba(229, 72, 77, 0.45)',
    darkText: false,
  },
  green: {
    name: 'Green',
    hex: '#30A46C',
    mutedBg: 'rgba(48, 164, 108, 0.18)',
    border: 'rgba(48, 164, 108, 0.45)',
    darkText: false,
  },
  yellow: {
    name: 'Yellow',
    hex: '#EAB308',
    mutedBg: 'rgba(234, 179, 8, 0.18)',
    border: 'rgba(234, 179, 8, 0.45)',
    darkText: true,
  },
  blue: {
    name: 'Blue',
    hex: '#0090FF',
    mutedBg: 'rgba(0, 144, 255, 0.18)',
    border: 'rgba(0, 144, 255, 0.45)',
    darkText: false,
  },
};

export const FINISH_PROGRESS = 56;
export const OUTER_TRACK_LAST_PROGRESS = 50;
export const OUTER_TRACK_LENGTH = 52;

/**
 * 52-tile shared outer track indexed 0..51 in clockwise order.
 * Each entry is [row, col] on the 15x15 grid (0-indexed).
 */
export const OUTER_TRACK: readonly [number, number][] = [
  // 0..4: Red arm top row moving right (starts at [6,1])
  [6, 1],
  [6, 2],
  [6, 3],
  [6, 4],
  [6, 5],
  // 5..10: Top arm left col moving up
  [5, 6],
  [4, 6],
  [3, 6],
  [2, 6],
  [1, 6],
  [0, 6],
  // 11..12: Top edge moving right
  [0, 7],
  [0, 8],
  // 13..17: Top arm right col moving down (Green starts at 13 = [1,8])
  [1, 8],
  [2, 8],
  [3, 8],
  [4, 8],
  [5, 8],
  // 18..23: Right arm top row moving right
  [6, 9],
  [6, 10],
  [6, 11],
  [6, 12],
  [6, 13],
  [6, 14],
  // 24..25: Right edge moving down
  [7, 14],
  [8, 14],
  // 26..30: Right arm bottom row moving left (Yellow starts at 26 = [8,13])
  [8, 13],
  [8, 12],
  [8, 11],
  [8, 10],
  [8, 9],
  // 31..36: Bottom arm right col moving down
  [9, 8],
  [10, 8],
  [11, 8],
  [12, 8],
  [13, 8],
  [14, 8],
  // 37..38: Bottom edge moving left
  [14, 7],
  [14, 6],
  // 39..43: Bottom arm left col moving up (Blue starts at 39 = [13,6])
  [13, 6],
  [12, 6],
  [11, 6],
  [10, 6],
  [9, 6],
  // 44..49: Left arm bottom row moving left
  [8, 5],
  [8, 4],
  [8, 3],
  [8, 2],
  [8, 1],
  [8, 0],
  // 50..51: Left edge moving up
  [7, 0],
  [6, 0],
] as const;

export const START_TRACK_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/** Outer track square right before each player's colored home column. */
export const HOME_ENTRANCE_TRACK_INDEX: Record<PlayerColor, number> = {
  red: 50,
  green: 11,
  yellow: 24,
  blue: 37,
};

/** Direction into home column for rendering entrance arrows. */
export const HOME_ENTRANCE_DIRECTION: Record<
  PlayerColor,
  'right' | 'down' | 'left' | 'up'
> = {
  red: 'right',
  green: 'down',
  yellow: 'left',
  blue: 'up',
};

export const STAR_SAFE_INDICES: readonly number[] = [8, 21, 34, 47] as const;

/** All 8 safe squares: 4 starting squares + 4 starred squares. */
export const SAFE_TRACK_INDICES: ReadonlySet<number> = new Set([
  0,
  8,
  13,
  21,
  26,
  34,
  39,
  47,
]);

/** 5-tile colored home columns (progress 51..55). */
export const HOME_COLUMNS: Record<PlayerColor, readonly [number, number][]> = {
  red: [
    [7, 1],
    [7, 2],
    [7, 3],
    [7, 4],
    [7, 5],
  ],
  green: [
    [1, 7],
    [2, 7],
    [3, 7],
    [4, 7],
    [5, 7],
  ],
  yellow: [
    [7, 13],
    [7, 12],
    [7, 11],
    [7, 10],
    [7, 9],
  ],
  blue: [
    [13, 7],
    [12, 7],
    [11, 7],
    [10, 7],
    [9, 7],
  ],
};

/**
 * Center coordinates [rowCenter, colCenter] in 0..15 grid units for home yard slots.
 */
export const YARD_SLOT_CENTERS: Record<
  PlayerColor,
  readonly [number, number][]
> = {
  red: [
    [2.0, 2.0],
    [2.0, 4.0],
    [4.0, 2.0],
    [4.0, 4.0],
  ],
  green: [
    [2.0, 11.0],
    [2.0, 13.0],
    [4.0, 11.0],
    [4.0, 13.0],
  ],
  yellow: [
    [11.0, 11.0],
    [11.0, 13.0],
    [13.0, 11.0],
    [13.0, 13.0],
  ],
  blue: [
    [11.0, 2.0],
    [11.0, 4.0],
    [13.0, 2.0],
    [13.0, 4.0],
  ],
};

/**
 * Center coordinates [rowCenter, colCenter] in 0..15 grid units inside each
 * player's finish triangle in the central 3x3 home block.
 */
export const FINISH_CENTERS: Record<PlayerColor, readonly [number, number]> = {
  red: [7.5, 6.45],
  green: [6.45, 7.5],
  yellow: [7.5, 8.55],
  blue: [8.55, 7.5],
};

export function getTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > OUTER_TRACK_LAST_PROGRESS) {
    return null;
  }
  return (START_TRACK_INDEX[color] + progress) % OUTER_TRACK_LENGTH;
}

export function isSafeTrackIndex(trackIndex: number): boolean {
  return SAFE_TRACK_INDICES.has(trackIndex);
}

/**
 * Returns the visual [rowCenter, colCenter] in 0..15 grid units for a token
 * at a given progress value (-1 = yard, 0..50 = outer track, 51..55 = home column, 56 = finish).
 */
export function getTokenBoardCenter(
  color: PlayerColor,
  tokenIndex: number,
  progress: number
): [number, number] {
  if (progress < 0) {
    const slot = YARD_SLOT_CENTERS[color][tokenIndex] ?? YARD_SLOT_CENTERS[color][0];
    return [slot[0], slot[1]];
  }
  if (progress <= OUTER_TRACK_LAST_PROGRESS) {
    const trackIdx = getTrackIndex(color, progress)!;
    const [r, c] = OUTER_TRACK[trackIdx];
    return [r + 0.5, c + 0.5];
  }
  if (progress < FINISH_PROGRESS) {
    const homeIdx = progress - (OUTER_TRACK_LAST_PROGRESS + 1);
    const [r, c] = HOME_COLUMNS[color][homeIdx];
    return [r + 0.5, c + 0.5];
  }
  const [fr, fc] = FINISH_CENTERS[color];
  return [fr, fc];
}

/**
 * Returns a stable key representing the logical board position of a token,
 * used for grouping/stacking tokens that share the same square or finish triangle.
 */
export function getTokenPositionKey(
  color: PlayerColor,
  tokenIndex: number,
  progress: number
): string {
  if (progress < 0) {
    return `yard:${color}:${tokenIndex}`;
  }
  if (progress <= OUTER_TRACK_LAST_PROGRESS) {
    return `track:${getTrackIndex(color, progress)}`;
  }
  if (progress < FINISH_PROGRESS) {
    return `home:${color}:${progress}`;
  }
  return `finish:${color}`;
}

/**
 * Seat assignment for 2, 3, or 4 players.
 * 2-player sits diagonally opposite (Red vs Yellow).
 * 3-player uses Red, Green, Yellow clockwise.
 * 4-player uses all 4 clockwise.
 */
export function getSeatColorsForCount(count: 2 | 3 | 4): PlayerColor[] {
  if (count === 2) return ['red', 'yellow'];
  if (count === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}
