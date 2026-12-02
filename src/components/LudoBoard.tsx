import React, { useMemo } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Star,
  Trophy,
} from 'lucide-react';
import {
  COLOR_PALETTE,
  FINISH_PROGRESS,
  HOME_COLUMNS,
  HOME_ENTRANCE_DIRECTION,
  HOME_ENTRANCE_TRACK_INDEX,
  OUTER_TRACK,
  PLAYER_COLORS_CLOCKWISE,
  PlayerColor,
  STAR_SAFE_INDICES,
  START_TRACK_INDEX,
  getTokenBoardCenter,
  getTokenPositionKey,
} from '../engine/boardMap';
import { PlayerState, TokenState } from '../engine/ludoEngine';

interface LudoBoardProps {
  players: PlayerState[];
  activeColor: PlayerColor;
  /** Visual progress overrides during tile-by-tile hop animation. */
  displayProgressMap: Record<string, number>;
  hoppingTokenId: string | null;
  hoppingStepKey: number;
  selectableTokenIds: Set<string>;
  onSelectToken: (tokenId: string) => void;
}

const STAR_SET = new Set<number>(STAR_SAFE_INDICES);

function getYardGridArea(color: PlayerColor): React.CSSProperties {
  switch (color) {
    case 'red':
      return { gridRow: '1 / 7', gridColumn: '1 / 7' };
    case 'green':
      return { gridRow: '1 / 7', gridColumn: '10 / 16' };
    case 'yellow':
      return { gridRow: '10 / 16', gridColumn: '10 / 16' };
    case 'blue':
      return { gridRow: '10 / 16', gridColumn: '1 / 7' };
  }
}

function getStackLayout(
  count: number,
  idx: number,
  isFinish: boolean,
  color: PlayerColor
): { dx: number; dy: number; scale: number } {
  if (count <= 1) {
    return { dx: 0, dy: 0, scale: isFinish ? 0.78 : 1 };
  }

  if (isFinish) {
    // Spread finished tokens neatly inside their home triangle
    const spread = 0.24;
    const offsets =
      count === 2
        ? [-0.5, 0.5]
        : count === 3
          ? [-0.8, 0, 0.8]
          : [-1.05, -0.35, 0.35, 1.05];
    const shift = (offsets[idx] ?? 0) * spread;
    if (color === 'red' || color === 'yellow') {
      return { dx: 0, dy: shift, scale: 0.62 };
    }
    return { dx: shift, dy: 0, scale: 0.62 };
  }

  if (count === 2) {
    const pair: [number, number][] = [
      [-0.17, -0.11],
      [0.17, 0.11],
    ];
    const [dx, dy] = pair[idx];
    return { dx, dy, scale: 0.78 };
  }
  if (count === 3) {
    const tri: [number, number][] = [
      [0, -0.18],
      [-0.18, 0.14],
      [0.18, 0.14],
    ];
    const [dx, dy] = tri[idx];
    return { dx, dy, scale: 0.68 };
  }
  if (count === 4) {
    const quad: [number, number][] = [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ];
    const [dx, dy] = quad[idx];
    return { dx, dy, scale: 0.62 };
  }

  const angle = (idx / count) * Math.PI * 2;
  const r = 0.21;
  return {
    dx: Math.cos(angle) * r,
    dy: Math.sin(angle) * r,
    scale: 0.55,
  };
}

export const LudoBoard: React.FC<LudoBoardProps> = ({
  players,
  activeColor,
  displayProgressMap,
  hoppingTokenId,
  hoppingStepKey,
  selectableTokenIds,
  onSelectToken,
}) => {
  const playerByColor = useMemo(() => {
    const map = new Map<PlayerColor, PlayerState>();
    for (const p of players) map.set(p.color, p);
    return map;
  }, [players]);

  // Reverse lookup maps for outer track special badges
  const startColorByTrack = useMemo(() => {
    const m = new Map<number, PlayerColor>();
    for (const c of PLAYER_COLORS_CLOCKWISE) {
      m.set(START_TRACK_INDEX[c], c);
    }
    return m;
  }, []);

  const entranceColorByTrack = useMemo(() => {
    const m = new Map<number, PlayerColor>();
    for (const c of PLAYER_COLORS_CLOCKWISE) {
      m.set(HOME_ENTRANCE_TRACK_INDEX[c], c);
    }
    return m;
  }, []);

  // Flatten all tokens and group by current visual square for clean stacking
  const positionedTokens = useMemo(() => {
    interface RenderedToken {
      token: TokenState;
      displayProgress: number;
      rowCenter: number;
      colCenter: number;
      dx: number;
      dy: number;
      scale: number;
      isMovable: boolean;
    }

    const groups = new Map<string, { token: TokenState; progress: number }[]>();
    for (const p of players) {
      for (const token of p.tokens) {
        const progress = displayProgressMap[token.id] ?? token.progress;
        const key = getTokenPositionKey(token.color, token.index, progress);
        const list = groups.get(key) ?? [];
        list.push({ token, progress });
        groups.set(key, list);
      }
    }

    const items: RenderedToken[] = [];
    for (const [, group] of groups) {
      group.forEach((entry, idx) => {
        const { token, progress } = entry;
        const [rowCenter, colCenter] = getTokenBoardCenter(
          token.color,
          token.index,
          progress
        );
        const { dx, dy, scale } = getStackLayout(
          group.length,
          idx,
          progress === FINISH_PROGRESS,
          token.color
        );
        items.push({
          token,
          displayProgress: progress,
          rowCenter,
          colCenter,
          dx,
          dy,
          scale,
          isMovable: selectableTokenIds.has(token.id),
        });
      });
    }

    return items;
  }, [players, displayProgressMap, selectableTokenIds]);

  return (
    <div className="w-full max-w-[650px] aspect-square bg-[#16181D] border border-[#262A34] rounded-xl p-2 sm:p-3">
      <div className="relative w-full h-full rounded-lg overflow-hidden border border-[#2C313D] bg-[#0D0E12]">
        {/* 15x15 CSS Grid */}
        <div
          className="grid w-full h-full"
          style={{
            gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
          }}
        >
          {/* 4 Corner Home Yards */}
          {PLAYER_COLORS_CLOCKWISE.map((color) => {
            const palette = COLOR_PALETTE[color];
            const seatPlayer = playerByColor.get(color);
            const isActiveSeat = Boolean(seatPlayer);
            const isTurn = isActiveSeat && activeColor === color;

            return (
              <div
                key={`yard-${color}`}
                style={{
                  ...getYardGridArea(color),
                  backgroundColor: isActiveSeat ? palette.mutedBg : '#121419',
                  borderColor: isTurn ? palette.hex : '#262A34',
                }}
                className={`p-[16.6667%] border transition-colors duration-200 ${
                  isActiveSeat ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <div
                  className="w-full h-full rounded-lg bg-[#121419] border grid grid-cols-2 grid-rows-2 place-items-center"
                  style={{
                    borderColor: isActiveSeat ? palette.border : '#242731',
                  }}
                >
                  {[0, 1, 2, 3].map((slotIdx) => (
                    <div
                      key={slotIdx}
                      className="w-[54%] h-[54%] rounded-full border"
                      style={{
                        backgroundColor: '#191C24',
                        borderColor: isActiveSeat ? palette.border : '#2B2F3C',
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* 52 Outer Track Squares */}
          {OUTER_TRACK.map(([row, col], trackIdx) => {
            const startColor = startColorByTrack.get(trackIdx);
            const isStarSafe = STAR_SET.has(trackIdx);
            const entranceColor = entranceColorByTrack.get(trackIdx);
            const startPalette = startColor ? COLOR_PALETTE[startColor] : null;
            const entrancePalette = entranceColor
              ? COLOR_PALETTE[entranceColor]
              : null;

            return (
              <div
                key={`track-${trackIdx}`}
                style={{
                  gridRow: row + 1,
                  gridColumn: col + 1,
                  backgroundColor: startPalette
                    ? startPalette.hex
                    : isStarSafe
                      ? '#1D2029'
                      : '#14161C',
                }}
                className="border-[0.5px] border-[#252935] flex items-center justify-center relative"
                title={
                  startColor
                    ? `${COLOR_PALETTE[startColor].name} Start (Safe)`
                    : isStarSafe
                      ? 'Safe Zone'
                      : entranceColor
                        ? `${COLOR_PALETTE[entranceColor].name} Home Entrance`
                        : undefined
                }
              >
                {/* 8 Safe Squares marked with crisp Star icons */}
                {startColor && (
                  <Star
                    className={`w-[52%] h-[52%] ${
                      startPalette?.darkText
                        ? 'text-[#0D0E12] fill-[#0D0E12]/20'
                        : 'text-white fill-white/25'
                    }`}
                    strokeWidth={2.2}
                  />
                )}
                {!startColor && isStarSafe && (
                  <Star
                    className="w-[52%] h-[52%] text-[#9BA3B4] fill-[#9BA3B4]/15"
                    strokeWidth={2}
                  />
                )}

                {/* Directional arrows at the entrance of each home column */}
                {entranceColor && entrancePalette && (
                  <span
                    className="flex items-center justify-center w-full h-full"
                    style={{ color: entrancePalette.hex }}
                  >
                    {HOME_ENTRANCE_DIRECTION[entranceColor] === 'right' && (
                      <ArrowRight className="w-[56%] h-[56%]" strokeWidth={2.5} />
                    )}
                    {HOME_ENTRANCE_DIRECTION[entranceColor] === 'down' && (
                      <ArrowDown className="w-[56%] h-[56%]" strokeWidth={2.5} />
                    )}
                    {HOME_ENTRANCE_DIRECTION[entranceColor] === 'left' && (
                      <ArrowLeft className="w-[56%] h-[56%]" strokeWidth={2.5} />
                    )}
                    {HOME_ENTRANCE_DIRECTION[entranceColor] === 'up' && (
                      <ArrowUp className="w-[56%] h-[56%]" strokeWidth={2.5} />
                    )}
                  </span>
                )}
              </div>
            );
          })}

          {/* 4 Colored Home Columns (5 tiles each) */}
          {PLAYER_COLORS_CLOCKWISE.map((color) => {
            const palette = COLOR_PALETTE[color];
            return HOME_COLUMNS[color].map(([row, col], idx) => (
              <div
                key={`home-${color}-${idx}`}
                style={{
                  gridRow: row + 1,
                  gridColumn: col + 1,
                  backgroundColor: palette.hex,
                }}
                className="border-[0.5px] border-[#0D0E12]/60 flex items-center justify-center"
              >
                <div className="w-[22%] h-[22%] rounded-full bg-[#0D0E12]/20" />
              </div>
            ));
          })}

          {/* Center 3x3 Finish Triangles */}
          <div
            style={{ gridRow: '7 / 10', gridColumn: '7 / 10' }}
            className="relative border border-[#252935] bg-[#121419]"
          >
            <svg
              viewBox="0 0 100 100"
              className="w-full h-full block"
              preserveAspectRatio="none"
            >
              {/* Red (Left) */}
              <polygon
                points="0,0 50,50 0,100"
                fill={COLOR_PALETTE.red.hex}
                fillOpacity="0.92"
                stroke="#0D0E12"
                strokeWidth="2"
              />
              {/* Green (Top) */}
              <polygon
                points="0,0 100,0 50,50"
                fill={COLOR_PALETTE.green.hex}
                fillOpacity="0.92"
                stroke="#0D0E12"
                strokeWidth="2"
              />
              {/* Yellow (Right) */}
              <polygon
                points="100,0 100,100 50,50"
                fill={COLOR_PALETTE.yellow.hex}
                fillOpacity="0.92"
                stroke="#0D0E12"
                strokeWidth="2"
              />
              {/* Blue (Bottom) */}
              <polygon
                points="0,100 50,50 100,100"
                fill={COLOR_PALETTE.blue.hex}
                fillOpacity="0.92"
                stroke="#0D0E12"
                strokeWidth="2"
              />
              <circle
                cx="50"
                cy="50"
                r="14"
                fill="#16181D"
                stroke="#2C313D"
                strokeWidth="2"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Trophy className="w-[20%] h-[20%] text-[#E5E7EB]" strokeWidth={2.2} />
            </div>
          </div>
        </div>

        {/* Overlay Layer for Animated Tokens */}
        <div className="absolute inset-0 pointer-events-none">
          {positionedTokens.map(
            ({
              token,
              rowCenter,
              colCenter,
              dx,
              dy,
              scale,
              isMovable,
            }) => {
              const palette = COLOR_PALETTE[token.color];
              const isHopping = hoppingTokenId === token.id;
              const leftPct = ((colCenter + dx) / 15) * 100;
              const topPct = ((rowCenter + dy) / 15) * 100;

              return (
                <button
                  key={token.id}
                  type="button"
                  disabled={!isMovable}
                  onClick={() => isMovable && onSelectToken(token.id)}
                  aria-label={`${palette.name} token ${token.index + 1}${
                    isMovable ? ' (movable)' : ''
                  }`}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: '5.1%',
                    height: '5.1%',
                    transform: `translate(-50%, -50%) scale(${scale})`,
                    transition:
                      'left 110ms linear, top 110ms linear, transform 140ms ease-out',
                    zIndex: isMovable ? 30 : isHopping ? 25 : 10 + token.index,
                  }}
                  className={`absolute pointer-events-auto rounded-full flex items-center justify-center focus:outline-none ${
                    isMovable ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {/* Clean pulsing ring for movable tokens */}
                  {isMovable && (
                    <span
                      className="absolute inset-[-4px] rounded-full border-2 animate-ring-pulse pointer-events-none"
                      style={{ borderColor: '#F9FAFB' }}
                    />
                  )}

                  {/* Tactile Token Disc */}
                  <span
                    key={isHopping ? `hop-${hoppingStepKey}` : 'idle'}
                    className={`w-full h-full rounded-full border-2 flex items-center justify-center shadow-sm ${
                      isHopping ? 'animate-token-hop' : ''
                    } ${isMovable ? 'ring-2 ring-[#F9FAFB]/80' : ''}`}
                    style={{
                      backgroundColor: palette.hex,
                      borderColor: '#F3F4F6',
                    }}
                  >
                    <span
                      className="w-[48%] h-[48%] rounded-full border flex items-center justify-center text-[8px] sm:text-[9px] font-bold leading-none"
                      style={{
                        borderColor: palette.darkText
                          ? 'rgba(13,14,18,0.35)'
                          : 'rgba(255,255,255,0.45)',
                        color: palette.darkText ? '#0D0E12' : '#FFFFFF',
                      }}
                    >
                      {token.index + 1}
                    </span>
                  </span>
                </button>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
};
