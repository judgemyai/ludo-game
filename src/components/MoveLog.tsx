import React from 'react';
import { ScrollText } from 'lucide-react';
import { COLOR_PALETTE } from '../engine/boardMap';
import { LogEntry } from '../engine/ludoEngine';

interface MoveLogProps {
  logs: LogEntry[];
}

export const MoveLog: React.FC<MoveLogProps> = ({ logs }) => {
  return (
    <div className="bg-[#16181D] border border-[#262A34] rounded-xl p-3.5 flex flex-col gap-2.5 flex-1 min-h-[180px] max-h-[280px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9CA3AF]">
          <ScrollText className="w-3.5 h-3.5" />
          <span>Match Log</span>
        </div>
        <span className="text-[11px] text-[#9CA3AF]">{logs.length} events</span>
      </div>

      <div className="obsidian-scroll overflow-y-auto flex-1 pr-1 flex flex-col gap-1.5">
        {logs.map((entry) => {
          const palette = COLOR_PALETTE[entry.color];
          return (
            <div
              key={entry.id}
              className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-start gap-2 ${
                entry.kind === 'capture'
                  ? 'bg-[#E5484D]/10 border-[#E5484D]/25'
                  : entry.kind === 'forfeit'
                    ? 'bg-[#EAB308]/10 border-[#EAB308]/25'
                    : entry.kind === 'finish'
                      ? 'bg-[#30A46C]/10 border-[#30A46C]/25'
                      : 'bg-[#111318] border-[#20242E]'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full mt-1 shrink-0"
                style={{ backgroundColor: palette.hex }}
              />
              <div className="min-w-0 leading-relaxed">
                <span className="font-medium text-[#E5E7EB]">
                  {entry.playerName}:{' '}
                </span>
                <span className="text-[#9CA3AF]">{entry.message}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
