import React from 'react';
import { ArrowRight, Medal, RotateCcw, Settings2, Trophy } from 'lucide-react';
import { COLOR_PALETTE } from '../engine/boardMap';
import { GameState } from '../engine/ludoEngine';

interface WinModalProps {
  state: GameState;
  onContinuePlacements: () => void;
  onRematch: () => void;
  onOpenSetup: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  state,
  onContinuePlacements,
  onRematch,
  onOpenSetup,
}) => {
  const winner = state.players.find((p) => p.color === state.winnerColor);
  if (!winner) return null;

  const winnerPalette = COLOR_PALETTE[winner.color];
  const unfinishedCount = state.players.filter(
    (p) => p.finishedRank === null
  ).length;
  const canContinueForPlacements =
    state.phase !== 'game_over' && unfinishedCount >= 2;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16181D] border border-[#2A2E39] rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
            style={{ backgroundColor: winnerPalette.hex }}
          >
            <Trophy
              className={`w-6 h-6 ${
                winnerPalette.darkText ? 'text-[#0D0E12]' : 'text-white'
              }`}
            />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-medium">
              {state.phase === 'game_over' ? 'Final Standings' : '1st Place Winner'}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F3F4F6]">
              {winner.name} Wins!
            </h2>
          </div>
        </div>

        {/* Standings List */}
        <div className="bg-[#111318] border border-[#222631] rounded-xl p-3 flex flex-col gap-2">
          {state.rankings.map((color, idx) => {
            const p = state.players.find((pl) => pl.color === color)!;
            const pal = COLOR_PALETTE[color];
            return (
              <div
                key={color}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#16181D] border border-[#242834]"
              >
                <div className="flex items-center gap-2.5">
                  <Medal
                    className={`w-4 h-4 ${
                      idx === 0
                        ? 'text-[#EAB308]'
                        : idx === 1
                          ? 'text-[#D1D5DB]'
                          : 'text-[#9CA3AF]'
                    }`}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: pal.hex }}
                  />
                  <span className="font-display font-semibold text-sm text-[#F3F4F6]">
                    {p.name}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#9CA3AF]">
                  #{idx + 1}
                </span>
              </div>
            );
          })}

          {state.players
            .filter((p) => p.finishedRank === null)
            .map((p) => (
              <div
                key={p.color}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#13151B] border border-[#1E222C] opacity-70"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full ml-6"
                    style={{ backgroundColor: COLOR_PALETTE[p.color].hex }}
                  />
                  <span className="font-display text-sm text-[#D1D5DB]">
                    {p.name}
                  </span>
                </div>
                <span className="text-xs text-[#6B7280]">In progress</span>
              </div>
            ))}
        </div>

        <div className="flex flex-col gap-2">
          {canContinueForPlacements && (
            <button
              type="button"
              onClick={onContinuePlacements}
              className="w-full py-2.5 px-4 rounded-xl bg-[#232733] hover:bg-[#2C3140] border border-[#383E4F] text-[#F3F4F6] font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>Continue for 2nd / 3rd Place</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRematch}
              className="py-2.5 px-4 rounded-xl bg-[#F3F4F6] hover:bg-white text-[#0D0E12] font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rematch</span>
            </button>

            <button
              type="button"
              onClick={onOpenSetup}
              className="py-2.5 px-4 rounded-xl bg-[#111318] hover:bg-[#1B1E26] border border-[#2A2E39] text-[#E5E7EB] font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Settings2 className="w-4 h-4" />
              <span>Setup</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
