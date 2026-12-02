import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  Settings2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { DicePanel } from './components/DicePanel';
import { LudoBoard } from './components/LudoBoard';
import { MoveLog } from './components/MoveLog';
import { PlayerCard } from './components/PlayerCard';
import { SetupModal } from './components/SetupModal';
import { WinModal } from './components/WinModal';
import {
  GameState,
  MoveOption,
  PlayerConfig,
  advanceTurn,
  applyMove,
  chooseBotMove,
  createInitialState,
  getCurrentPlayer,
  rollDice,
} from './engine/ludoEngine';

const DEFAULT_PLAYERS: PlayerConfig[] = [
  { color: 'red', name: 'Player 1', type: 'human' },
  { color: 'green', name: 'Bot Alpha', type: 'bot' },
  { color: 'yellow', name: 'Bot Beta', type: 'bot' },
  { color: 'blue', name: 'Bot Gamma', type: 'bot' },
];

const HOP_DURATION_MS = 120;

export function App() {
  const [playerConfigs, setPlayerConfigs] =
    useState<PlayerConfig[]>(DEFAULT_PLAYERS);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState(DEFAULT_PLAYERS)
  );
  const [showSetupModal, setShowSetupModal] = useState<boolean>(true);
  const [showWinnerModal, setShowWinnerModal] = useState<boolean>(false);
  const [hasShownFirstPlaceModal, setHasShownFirstPlaceModal] =
    useState<boolean>(false);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [autoMoveSingleChoice, setAutoMoveSingleChoice] =
    useState<boolean>(true);

  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState<boolean>(false);
  const [displayProgressMap, setDisplayProgressMap] = useState<
    Record<string, number>
  >({});
  const [hoppingTokenId, setHoppingTokenId] = useState<string | null>(null);
  const [hoppingStepKey, setHoppingStepKey] = useState<number>(0);

  const timeoutsRef = useRef<number[]>([]);
  const gameSessionRef = useRef<number>(0);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const clearAllTimers = useCallback(() => {
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const currentPlayer = getCurrentPlayer(gameState);

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  };

  const startNewGame = useCallback(
    (configs: PlayerConfig[]) => {
      clearAllTimers();
      gameSessionRef.current += 1;
      setPlayerConfigs(configs);
      setGameState(createInitialState(configs));
      setIsRolling(false);
      setIsAnimatingMove(false);
      setDisplayProgressMap({});
      setHoppingTokenId(null);
      setShowSetupModal(false);
      setShowWinnerModal(false);
      setHasShownFirstPlaceModal(false);
    },
    [clearAllTimers]
  );

  const handleRematch = useCallback(() => {
    startNewGame(playerConfigs);
  }, [playerConfigs, startNewGame]);

  const executeAnimatedMove = useCallback(
    (move: MoveOption) => {
      if (isAnimatingMove || isRolling) return;
      const session = gameSessionRef.current;

      setIsAnimatingMove(true);

      const steps: number[] = [];
      if (move.exitsYard) {
        steps.push(0);
      } else {
        for (let p = move.fromProgress + 1; p <= move.toProgress; p++) {
          steps.push(p);
        }
      }

      if (move.exitsYard) {
        soundEngine.playExitYard();
      }

      steps.forEach((stepProgress, idx) => {
        scheduleTimer(() => {
          if (gameSessionRef.current !== session) return;

          setDisplayProgressMap({ [move.tokenId]: stepProgress });
          setHoppingTokenId(move.tokenId);
          setHoppingStepKey((k) => k + 1);

          if (!move.exitsYard) {
            soundEngine.playHop(idx);
          }
        }, idx * HOP_DURATION_MS);
      });

      const totalDelay = steps.length * HOP_DURATION_MS + 40;
      scheduleTimer(() => {
        if (gameSessionRef.current !== session) return;

        const latest = gameStateRef.current;
        const { nextState, result } = applyMove(latest, move.tokenId);

        setDisplayProgressMap({});
        setHoppingTokenId(null);
        setIsAnimatingMove(false);

        if (!result) return;

        setGameState(nextState);

        if (result.firstPlaceJustWon || result.gameOverNow) {
          soundEngine.playWin();
        } else if (result.capturedTokens.length > 0) {
          soundEngine.playCapture();
        } else if (move.reachesFinish) {
          soundEngine.playFinishToken();
        }

        if (
          (result.firstPlaceJustWon && !hasShownFirstPlaceModal) ||
          result.gameOverNow
        ) {
          setShowWinnerModal(true);
          if (result.firstPlaceJustWon) {
            setHasShownFirstPlaceModal(true);
          }
        }
      }, totalDelay);
    },
    [hasShownFirstPlaceModal, isAnimatingMove, isRolling, scheduleTimer]
  );

  const handleRoll = useCallback(() => {
    if (
      gameState.phase !== 'awaiting_roll' ||
      isRolling ||
      isAnimatingMove ||
      showSetupModal ||
      showWinnerModal
    ) {
      return;
    }

    const session = gameSessionRef.current;
    setIsRolling(true);
    soundEngine.playDiceRoll();

    scheduleTimer(() => {
      if (gameSessionRef.current !== session) return;
      setIsRolling(false);
      const next = rollDice(gameStateRef.current);
      setGameState(next);
      if (next.phase === 'turn_forfeit') {
        soundEngine.playForfeit();
      }
    }, 360);
  }, [
    gameState.phase,
    isAnimatingMove,
    isRolling,
    scheduleTimer,
    showSetupModal,
    showWinnerModal,
  ]);

  // Keyboard shortcut: Space to roll on human turn
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (
        currentPlayer.type === 'human' &&
        gameState.phase === 'awaiting_roll' &&
        !isRolling &&
        !isAnimatingMove &&
        !showSetupModal &&
        !showWinnerModal
      ) {
        e.preventDefault();
        handleRoll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentPlayer.type,
    gameState.phase,
    handleRoll,
    isAnimatingMove,
    isRolling,
    showSetupModal,
    showWinnerModal,
  ]);

  // Automated state transitions: no_moves (1s), turn_forfeit (1.2s), Bot turns, Auto-Move Single Choice
  useEffect(() => {
    if (showSetupModal || showWinnerModal || isRolling || isAnimatingMove) {
      return;
    }

    const session = gameSessionRef.current;

    if (gameState.phase === 'no_moves') {
      scheduleTimer(() => {
        if (gameSessionRef.current !== session) return;
        setGameState((prev) => advanceTurn(prev));
      }, 1000);
      return;
    }

    if (gameState.phase === 'turn_forfeit') {
      scheduleTimer(() => {
        if (gameSessionRef.current !== session) return;
        setGameState((prev) => advanceTurn(prev));
      }, 1200);
      return;
    }

    if (gameState.phase === 'awaiting_roll' && currentPlayer.type === 'bot') {
      scheduleTimer(() => {
        if (gameSessionRef.current !== session) return;
        handleRoll();
      }, 420);
      return;
    }

    if (gameState.phase === 'selecting_move') {
      if (currentPlayer.type === 'bot') {
        const botMove = chooseBotMove(gameState);
        if (botMove) {
          scheduleTimer(() => {
            if (gameSessionRef.current !== session) return;
            executeAnimatedMove(botMove);
          }, 360);
        }
      } else if (
        autoMoveSingleChoice &&
        gameState.legalMoves.length === 1
      ) {
        const onlyMove = gameState.legalMoves[0];
        scheduleTimer(() => {
          if (gameSessionRef.current !== session) return;
          executeAnimatedMove(onlyMove);
        }, 220);
      }
    }
  }, [
    autoMoveSingleChoice,
    currentPlayer.type,
    executeAnimatedMove,
    gameState,
    handleRoll,
    isAnimatingMove,
    isRolling,
    scheduleTimer,
    showSetupModal,
    showWinnerModal,
  ]);

  const selectableTokenIds = useMemo(() => {
    if (
      gameState.phase !== 'selecting_move' ||
      currentPlayer.type !== 'human' ||
      isAnimatingMove ||
      isRolling
    ) {
      return new Set<string>();
    }
    return new Set(gameState.legalMoves.map((m) => m.tokenId));
  }, [
    currentPlayer.type,
    gameState.legalMoves,
    gameState.phase,
    isAnimatingMove,
    isRolling,
  ]);

  const handleSelectToken = useCallback(
    (tokenId: string) => {
      if (!selectableTokenIds.has(tokenId)) return;
      const move = gameState.legalMoves.find((m) => m.tokenId === tokenId);
      if (move) {
        executeAnimatedMove(move);
      }
    },
    [executeAnimatedMove, gameState.legalMoves, selectableTokenIds]
  );

  return (
    <div className="min-h-screen bg-[#0D0E12] text-[#F3F4F6] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#20232D] bg-[#111318]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid grid-cols-2 gap-0.5 p-1.5 rounded-lg bg-[#181B22] border border-[#282C38]">
              <span className="w-2 h-2 rounded-xs bg-[#E5484D]" />
              <span className="w-2 h-2 rounded-xs bg-[#30A46C]" />
              <span className="w-2 h-2 rounded-xs bg-[#0090FF]" />
              <span className="w-2 h-2 rounded-xs bg-[#EAB308]" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg tracking-tight leading-none">
                LUDO
              </h1>
              <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                Turn {gameState.turnCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Auto-Move Single Choice Toggle */}
            <button
              type="button"
              onClick={() => setAutoMoveSingleChoice((v) => !v)}
              title="Automatically execute move when only one legal option exists"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                autoMoveSingleChoice
                  ? 'bg-[#1D222D] border-[#384152] text-[#F3F4F6]'
                  : 'bg-[#14161C] border-[#242834] text-[#9CA3AF]'
              }`}
            >
              <Zap
                className={`w-3.5 h-3.5 ${
                  autoMoveSingleChoice ? 'text-[#EAB308]' : 'text-[#6B7280]'
                }`}
              />
              <span className="hidden sm:inline">Auto-Move Single</span>
              <span className="sm:hidden">Auto</span>
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded-lg bg-[#16181D] border border-[#262A34] text-[#D1D5DB] hover:bg-[#1E2129] cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#9CA3AF]" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            {/* Restart */}
            <button
              type="button"
              onClick={handleRematch}
              title="Restart current match"
              className="p-2 rounded-lg bg-[#16181D] border border-[#262A34] text-[#D1D5DB] hover:bg-[#1E2129] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Match Setup */}
            <button
              type="button"
              onClick={() => setShowSetupModal(true)}
              className="px-3 py-1.5 rounded-lg bg-[#16181D] border border-[#262A34] hover:bg-[#1E2129] text-xs font-medium text-[#E5E7EB] flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Setup</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        {/* Left: 15x15 Board */}
        <div className="flex items-center justify-center w-full">
          <LudoBoard
            players={gameState.players}
            activeColor={currentPlayer.color}
            displayProgressMap={displayProgressMap}
            hoppingTokenId={hoppingTokenId}
            hoppingStepKey={hoppingStepKey}
            selectableTokenIds={selectableTokenIds}
            onSelectToken={handleSelectToken}
          />
        </div>

        {/* Right: Controls, Players, Log */}
        <aside className="flex flex-col gap-3.5 w-full">
          <DicePanel
            currentPlayer={currentPlayer}
            diceValue={gameState.diceValue}
            phase={gameState.phase}
            isRolling={isRolling}
            isAnimatingMove={isAnimatingMove}
            consecutiveSixes={gameState.consecutiveSixes}
            legalMovesCount={gameState.legalMoves.length}
            onRoll={handleRoll}
          />

          {/* Player Roster */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {gameState.players.map((player, idx) => (
              <PlayerCard
                key={player.color}
                player={player}
                isActive={
                  gameState.phase !== 'game_over' &&
                  idx === gameState.currentPlayerIndex
                }
              />
            ))}
          </div>

          <MoveLog logs={gameState.logs} />
        </aside>
      </main>

      {showSetupModal && (
        <SetupModal
          initialPlayers={playerConfigs}
          canClose={true}
          onClose={() => setShowSetupModal(false)}
          onStartGame={startNewGame}
        />
      )}

      {showWinnerModal && gameState.winnerColor && (
        <WinModal
          state={gameState}
          onContinuePlacements={() => {
            setGameState((prev) => ({
              ...prev,
              continuingForPlacements: true,
            }));
            setShowWinnerModal(false);
          }}
          onRematch={handleRematch}
          onOpenSetup={() => {
            setShowWinnerModal(false);
            setShowSetupModal(true);
          }}
        />
      )}
    </div>
  );
}

export default App;
