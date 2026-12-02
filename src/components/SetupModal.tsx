import React, { useState } from 'react';
import { Bot, Play, User, Users, X } from 'lucide-react';
import {
  COLOR_PALETTE,
  PlayerColor,
  getSeatColorsForCount,
} from '../engine/boardMap';
import { PlayerConfig, PlayerType } from '../engine/ludoEngine';

interface SetupModalProps {
  initialPlayers?: PlayerConfig[];
  canClose: boolean;
  onClose: () => void;
  onStartGame: (players: PlayerConfig[]) => void;
}

const DEFAULT_SEATS: Record<
  PlayerColor,
  { name: string; type: PlayerType }
> = {
  red: { name: 'Player 1', type: 'human' },
  green: { name: 'Bot Alpha', type: 'bot' },
  yellow: { name: 'Bot Beta', type: 'bot' },
  blue: { name: 'Bot Gamma', type: 'bot' },
};

export const SetupModal: React.FC<SetupModalProps> = ({
  initialPlayers,
  canClose,
  onClose,
  onStartGame,
}) => {
  const initialCount =
    initialPlayers && (initialPlayers.length === 2 || initialPlayers.length === 3 || initialPlayers.length === 4)
      ? initialPlayers.length
      : 4;

  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(initialCount);

  const [seatSettings, setSeatSettings] = useState<
    Record<PlayerColor, { name: string; type: PlayerType }>
  >(() => {
    const base = { ...DEFAULT_SEATS };
    if (initialPlayers) {
      for (const p of initialPlayers) {
        base[p.color] = { name: p.name, type: p.type };
      }
    }
    return base;
  });

  const activeColors = getSeatColorsForCount(playerCount);

  const handleNameChange = (color: PlayerColor, name: string) => {
    setSeatSettings((prev) => ({
      ...prev,
      [color]: { ...prev[color], name },
    }));
  };

  const handleToggleType = (color: PlayerColor) => {
    setSeatSettings((prev) => {
      const nextType: PlayerType =
        prev[color].type === 'human' ? 'bot' : 'human';
      return {
        ...prev,
        [color]: { ...prev[color], type: nextType },
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const configs: PlayerConfig[] = activeColors.map((color) => ({
      color,
      name:
        seatSettings[color].name.trim() || COLOR_PALETTE[color].name,
      type: seatSettings[color].type,
    }));
    onStartGame(configs);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#16181D] border border-[#2A2E39] rounded-2xl p-5 sm:p-6 flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F3F4F6]">
              Match Setup
            </h2>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Choose player count, seats, and AI opponents.
            </p>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#222631] cursor-pointer"
              aria-label="Close setup"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Player Count Selector */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Players</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([2, 3, 4] as const).map((count) => {
              const selected = playerCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setPlayerCount(count)}
                  className={`py-2 px-3 rounded-lg border text-sm font-display font-semibold cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#232733] border-[#F3F4F6] text-[#F3F4F6]'
                      : 'bg-[#111318] border-[#242834] text-[#9CA3AF] hover:border-[#3A4052]'
                  }`}
                >
                  {count} Players
                </button>
              );
            })}
          </div>
        </div>

        {/* Seat List */}
        <div className="flex flex-col gap-2.5">
          {activeColors.map((color) => {
            const palette = COLOR_PALETTE[color];
            const seat = seatSettings[color];
            const isBot = seat.type === 'bot';

            return (
              <div
                key={color}
                className="bg-[#111318] border border-[#242834] rounded-xl p-2.5 flex items-center gap-2.5"
              >
                <span
                  className="w-3.5 h-8 rounded-md shrink-0"
                  style={{ backgroundColor: palette.hex }}
                  title={palette.name}
                />

                <label htmlFor={`player-name-${color}`} className="sr-only">
                  {palette.name} player name
                </label>
                <input
                  id={`player-name-${color}`}
                  name={`player-name-${color}`}
                  type="text"
                  maxLength={18}
                  value={seat.name}
                  onChange={(e) => handleNameChange(color, e.target.value)}
                  placeholder={palette.name}
                  className="flex-1 min-w-0 bg-[#16181D] border border-[#2A2E39] focus:border-[#4B5563] focus:outline-none rounded-lg px-2.5 py-1.5 text-sm font-display text-[#F3F4F6] placeholder-[#6B7280]"
                />

                <button
                  type="button"
                  onClick={() => handleToggleType(color)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isBot
                      ? 'bg-[#1E222C] border-[#343A4A] text-[#D1D5DB]'
                      : 'bg-[#30A46C]/15 border-[#30A46C]/45 text-[#4ADE80]'
                  }`}
                >
                  {isBot ? (
                    <>
                      <Bot className="w-3.5 h-3.5" />
                      <span>AI Bot</span>
                    </>
                  ) : (
                    <>
                      <User className="w-3.5 h-3.5" />
                      <span>Human</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          className="w-full py-2.5 px-4 rounded-xl bg-[#F3F4F6] hover:bg-white text-[#0D0E12] font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Start Match</span>
        </button>
      </form>
    </div>
  );
};
