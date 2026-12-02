import React from 'react';
import { Bot, Dices, Sparkles } from 'lucide-react';
import { COLOR_PALETTE } from '../engine/boardMap';
import { PlayerState, TurnPhase } from '../engine/ludoEngine';

interface DicePanelProps {
  currentPlayer: PlayerState;
  diceValue: number | null;
  phase: TurnPhase;
  isRolling: boolean;
  isAnimatingMove: boolean;
  consecutiveSixes: number;
  legalMovesCount: number;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export const DicePanel: React.FC<DicePanelProps> = ({
  currentPlayer,
  diceValue,
  phase,
  isRolling,
  isAnimatingMove,
  consecutiveSixes,
  legalMovesCount,
  onRoll,
}) => {
  const palette = COLOR_PALETTE[currentPlayer.color];
  const isHumanTurn = currentPlayer.type === 'human';
  const canRoll =
    isHumanTurn &&
    phase === 'awaiting_roll' &&
    !isRolling &&
    !isAnimatingMove;

  const displayValue = diceValue ?? 1;
  const pips = PIP_POSITIONS[displayValue] ?? PIP_POSITIONS[1];

  let statusText = '';
  let statusTone: 'neutral' | 'warning' | 'accent' = 'neutral';

  if (phase === 'game_over') {
    statusText = 'Match complete';
  } else if (isRolling) {
    statusText = 'Rolling die...';
  } else if (isAnimatingMove) {
    statusText = 'Moving token...';
  } else if (phase === 'turn_forfeit') {
    statusText = 'Three consecutive 6s! Turn forfeited.';
    statusTone = 'warning';
  } else if (phase === 'no_moves') {
    statusText = 'No valid moves';
    statusTone = 'warning';
  } else if (phase === 'selecting_move') {
    statusText = isHumanTurn
      ? `Select a highlighted token (${legalMovesCount} option${
          legalMovesCount === 1 ? '' : 's'
        })`
      : `${currentPlayer.name} is choosing a move...`;
    statusTone = 'accent';
  } else if (phase === 'awaiting_roll') {
    statusText = isHumanTurn
      ? 'Ready to roll'
      : `${currentPlayer.name} is rolling...`;
  }

  return (
    <div className="bg-[#16181D] border border-[#262A34] rounded-xl p-4 flex flex-col gap-3.5">
      {/* Active Turn Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0 border border-white/20"
            style={{ backgroundColor: palette.hex }}
          />
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-[#9CA3AF] font-medium">
              Current Turn
            </div>
            <div className="font-display font-semibold text-base text-[#F3F4F6] truncate flex items-center gap-1.5">
              <span>{currentPlayer.name}</span>
              {currentPlayer.type === 'bot' && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#23262F] text-[#9CA3AF] text-[10px] font-sans font-medium">
                  <Bot className="w-3 h-3" />
                  BOT
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Consecutive 6s Indicator */}
        <div
          className="flex flex-col items-end gap-1"
          title="Consecutive 6s (3 forfeits turn)"
        >
          <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            6-Streak
          </span>
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2 h-2 rounded-full border transition-colors"
                style={{
                  backgroundColor:
                    i < consecutiveSixes
                      ? consecutiveSixes >= 3
                        ? '#E5484D'
                        : '#EAB308'
                      : 'transparent',
                  borderColor:
                    i < consecutiveSixes
                      ? consecutiveSixes >= 3
                        ? '#E5484D'
                        : '#EAB308'
                      : '#353947',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Tactile Die + Roll Button */}
      <div className="flex items-center gap-4 bg-[#111318] border border-[#222631] rounded-lg p-3">
        <button
          type="button"
          onClick={onRoll}
          disabled={!canRoll}
          aria-label="Roll Die"
          style={{ perspective: '400px' }}
          className={`relative w-16 h-16 shrink-0 rounded-xl border flex items-center justify-center transition-colors ${
            canRoll
              ? 'cursor-pointer hover:border-[#4B5563] active:scale-95'
              : 'cursor-default'
          }`}
        >
          <div
            className={`w-full h-full rounded-xl bg-[#1B1E26] border border-[#323746] p-2.5 grid grid-cols-3 grid-rows-3 place-items-center ${
              isRolling ? 'animate-dice-tumble' : ''
            }`}
            style={{
              borderColor: canRoll ? palette.hex : '#323746',
            }}
          >
            {Array.from({ length: 9 }).map((_, idx) => {
              const showPip = pips.includes(idx);
              return (
                <span
                  key={idx}
                  className={`w-2.5 h-2.5 rounded-full transition-opacity duration-100 ${
                    showPip ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    backgroundColor:
                      diceValue === 6 && !isRolling ? palette.hex : '#F3F4F6',
                  }}
                />
              );
            })}
          </div>
        </button>

        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-[#F3F4F6] tabular-nums">
              {isRolling ? '...' : diceValue !== null ? diceValue : '—'}
            </span>
            {diceValue === 6 && !isRolling && phase !== 'turn_forfeit' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#EAB308]">
                <Sparkles className="w-3 h-3" />
                Bonus Roll
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onRoll}
            disabled={!canRoll}
            style={{
              backgroundColor: canRoll ? palette.hex : '#222631',
              color: canRoll ? '#0D0E12' : '#9CA3AF',
            }}
            className={`w-full py-2 px-3 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-opacity ${
              canRoll
                ? 'cursor-pointer hover:opacity-90 active:opacity-80'
                : 'cursor-not-allowed'
            }`}
          >
            <Dices className="w-4 h-4" />
            <span>{canRoll ? 'Roll Dice' : isRolling ? 'Rolling...' : 'Wait'}</span>
          </button>
        </div>
      </div>

      {/* Status Message */}
      <div
        className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-between ${
          statusTone === 'warning'
            ? 'bg-[#E5484D]/10 border-[#E5484D]/35 text-[#F87171]'
            : statusTone === 'accent'
              ? 'bg-[#1D2028] border-[#323746] text-[#F3F4F6]'
              : 'bg-[#121419] border-[#222631] text-[#9CA3AF]'
        }`}
      >
        <span>{statusText}</span>
        {canRoll && (
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] rounded bg-[#1B1E26] border border-[#2D3240] text-[#9CA3AF]">
            Space
          </kbd>
        )}
      </div>
    </div>
  );
};
