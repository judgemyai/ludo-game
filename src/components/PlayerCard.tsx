import React from 'react';
import { Bot, Medal, User } from 'lucide-react';
import { COLOR_PALETTE, FINISH_PROGRESS } from '../engine/boardMap';
import { PlayerState } from '../engine/ludoEngine';

interface PlayerCardProps {
  player: PlayerState;
  isActive: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({ player, isActive }) => {
  const palette = COLOR_PALETTE[player.color];
  const finishedCount = player.tokens.filter(
    (t) => t.progress === FINISH_PROGRESS
  ).length;

  return (
    <div
      style={{
        borderColor: isActive ? palette.hex : '#242732',
      }}
      className={`bg-[#16181D] border rounded-xl px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 ${
        player.finishedRank !== null ? 'opacity-75' : ''
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-2.5 h-8 rounded-full shrink-0"
          style={{ backgroundColor: palette.hex }}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display font-semibold text-sm text-[#F3F4F6] truncate">
              {player.name}
            </span>
            {player.type === 'bot' ? (
              <Bot className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
            )}
          </div>
          <div className="text-[11px] text-[#9CA3AF]">
            {player.finishedRank !== null
              ? `Finished #${player.finishedRank}`
              : isActive
                ? 'Active turn'
                : `${finishedCount}/4 home`}
          </div>
        </div>
      </div>

      {/* 4 Token Status Pips or Rank Badge */}
      {player.finishedRank !== null ? (
        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#222631] border border-[#323746] text-xs font-display font-semibold text-[#EAB308]">
          <Medal className="w-3.5 h-3.5" />#{player.finishedRank}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 shrink-0">
          {player.tokens.map((token) => {
            const isHome = token.progress === FINISH_PROGRESS;
            const isOut = token.progress >= 0 && token.progress < FINISH_PROGRESS;
            return (
              <span
                key={token.id}
                title={
                  isHome ? 'Finished' : isOut ? 'On track' : 'In yard'
                }
                className="w-2.5 h-2.5 rounded-full border"
                style={{
                  backgroundColor: isHome
                    ? palette.hex
                    : isOut
                      ? palette.mutedBg
                      : 'transparent',
                  borderColor: isHome || isOut ? palette.hex : '#353947',
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
