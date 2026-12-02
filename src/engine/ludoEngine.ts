import {
  FINISH_PROGRESS,
  OUTER_TRACK_LAST_PROGRESS,
  OUTER_TRACK_LENGTH,
  PlayerColor,
  getTrackIndex,
  isSafeTrackIndex,
} from './boardMap';

export type PlayerType = 'human' | 'bot';

export interface PlayerConfig {
  color: PlayerColor;
  name: string;
  type: PlayerType;
}

export interface TokenState {
  id: string;
  color: PlayerColor;
  index: number; // 0..3
  /**
   * -1: home yard
   * 0..50: shared outer track steps from player's start square
   * 51..55: colored home column
   * 56: center finish triangle
   */
  progress: number;
}

export interface PlayerState {
  color: PlayerColor;
  name: string;
  type: PlayerType;
  tokens: TokenState[];
  finishedRank: number | null; // 1 = 1st, 2 = 2nd, etc.
}

export type TurnPhase =
  | 'awaiting_roll'
  | 'selecting_move'
  | 'no_moves'
  | 'turn_forfeit'
  | 'game_over';

export interface MoveOption {
  tokenId: string;
  color: PlayerColor;
  tokenIndex: number;
  fromProgress: number;
  toProgress: number;
  exitsYard: boolean;
  reachesFinish: boolean;
  landsOnSafeZone: boolean;
  entersHomeColumn: boolean;
  targetTrackIndex: number | null;
  capturedTokenIds: string[];
  grantsBonusTurn: boolean;
}

export interface LogEntry {
  id: number;
  color: PlayerColor;
  playerName: string;
  message: string;
  kind: 'roll' | 'move' | 'capture' | 'forfeit' | 'finish' | 'info';
}

export interface GameState {
  players: PlayerState[];
  currentPlayerIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  consecutiveSixes: number;
  legalMoves: MoveOption[];
  rankings: PlayerColor[];
  winnerColor: PlayerColor | null;
  /** True when 1st place has been decided and user chose to continue for 2nd/3rd. */
  continuingForPlacements: boolean;
  turnCount: number;
  logs: LogEntry[];
  nextLogId: number;
}

export interface MoveResult {
  move: MoveOption;
  capturedTokens: TokenState[];
  playerFinishedNow: boolean;
  gameOverNow: boolean;
  firstPlaceJustWon: boolean;
}

function clonePlayers(players: PlayerState[]): PlayerState[] {
  return players.map((p) => ({
    ...p,
    tokens: p.tokens.map((t) => ({ ...t })),
  }));
}

function appendLog(
  state: GameState,
  color: PlayerColor,
  playerName: string,
  message: string,
  kind: LogEntry['kind']
): { logs: LogEntry[]; nextLogId: number } {
  const entry: LogEntry = {
    id: state.nextLogId,
    color,
    playerName,
    message,
    kind,
  };
  const logs = [entry, ...state.logs].slice(0, 60);
  return { logs, nextLogId: state.nextLogId + 1 };
}

export function createInitialState(configs: PlayerConfig[]): GameState {
  const players: PlayerState[] = configs.map((cfg) => ({
    color: cfg.color,
    name: cfg.name.trim() || cfg.color.toUpperCase(),
    type: cfg.type,
    finishedRank: null,
    tokens: [0, 1, 2, 3].map((idx) => ({
      id: `${cfg.color}-${idx}`,
      color: cfg.color,
      index: idx,
      progress: -1,
    })),
  }));

  const first = players[0];
  return {
    players,
    currentPlayerIndex: 0,
    phase: 'awaiting_roll',
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    rankings: [],
    winnerColor: null,
    continuingForPlacements: false,
    turnCount: 1,
    logs: [
      {
        id: 1,
        color: first.color,
        playerName: first.name,
        message: 'Match started. Waiting for roll.',
        kind: 'info',
      },
    ],
    nextLogId: 2,
  };
}

export function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex];
}

/**
 * Finds the next active (unfinished) player index in clockwise order.
 */
export function getNextActivePlayerIndex(
  players: PlayerState[],
  fromIndex: number
): number {
  const count = players.length;
  for (let step = 1; step <= count; step++) {
    const idx = (fromIndex + step) % count;
    if (players[idx].finishedRank === null) {
      return idx;
    }
  }
  return fromIndex;
}

/**
 * Computes all legal moves for the current player given `diceValue`.
 */
export function computeLegalMoves(
  players: PlayerState[],
  playerIndex: number,
  diceValue: number
): MoveOption[] {
  const player = players[playerIndex];
  if (!player || player.finishedRank !== null) return [];

  const moves: MoveOption[] = [];

  for (const token of player.tokens) {
    if (token.progress === FINISH_PROGRESS) {
      continue;
    }

    let toProgress: number;
    const exitsYard = token.progress === -1;

    if (exitsYard) {
      if (diceValue !== 6) continue;
      toProgress = 0;
    } else {
      toProgress = token.progress + diceValue;
      // Exact roll required to enter center finish triangle
      if (toProgress > FINISH_PROGRESS) continue;
    }

    const reachesFinish = toProgress === FINISH_PROGRESS;
    const targetTrackIndex =
      toProgress <= OUTER_TRACK_LAST_PROGRESS
        ? getTrackIndex(player.color, toProgress)
        : null;

    const landsOnSafeZone =
      targetTrackIndex !== null && isSafeTrackIndex(targetTrackIndex);
    const entersHomeColumn =
      token.progress <= OUTER_TRACK_LAST_PROGRESS &&
      toProgress > OUTER_TRACK_LAST_PROGRESS &&
      toProgress < FINISH_PROGRESS;

    const capturedTokenIds: string[] = [];
    if (targetTrackIndex !== null && !landsOnSafeZone) {
      for (const otherPlayer of players) {
        if (otherPlayer.color === player.color) continue;
        for (const oppToken of otherPlayer.tokens) {
          if (
            oppToken.progress >= 0 &&
            oppToken.progress <= OUTER_TRACK_LAST_PROGRESS
          ) {
            const oppTrackIdx = getTrackIndex(otherPlayer.color, oppToken.progress);
            if (oppTrackIdx === targetTrackIndex) {
              capturedTokenIds.push(oppToken.id);
            }
          }
        }
      }
    }

    const grantsBonusTurn =
      diceValue === 6 || capturedTokenIds.length > 0 || reachesFinish;

    moves.push({
      tokenId: token.id,
      color: player.color,
      tokenIndex: token.index,
      fromProgress: token.progress,
      toProgress,
      exitsYard,
      reachesFinish,
      landsOnSafeZone,
      entersHomeColumn,
      targetTrackIndex,
      capturedTokenIds,
      grantsBonusTurn,
    });
  }

  return moves;
}

export function getLegalMoves(state: GameState): MoveOption[] {
  return state.legalMoves;
}

export function rollDice(state: GameState, forcedRoll?: number): GameState {
  if (state.phase !== 'awaiting_roll') {
    return state;
  }

  const roll =
    forcedRoll !== undefined
      ? Math.max(1, Math.min(6, Math.floor(forcedRoll)))
      : Math.floor(Math.random() * 6) + 1;

  const currentPlayer = getCurrentPlayer(state);
  const newConsecutiveSixes = roll === 6 ? state.consecutiveSixes + 1 : 0;

  // Three-sixes rule: rolling three consecutive 6s immediately forfeits the turn
  if (newConsecutiveSixes >= 3) {
    const { logs, nextLogId } = appendLog(
      state,
      currentPlayer.color,
      currentPlayer.name,
      `Rolled a third consecutive 6 — turn forfeited!`,
      'forfeit'
    );
    return {
      ...state,
      diceValue: roll,
      consecutiveSixes: newConsecutiveSixes,
      legalMoves: [],
      phase: 'turn_forfeit',
      logs,
      nextLogId,
    };
  }

  const legalMoves = computeLegalMoves(
    state.players,
    state.currentPlayerIndex,
    roll
  );

  if (legalMoves.length === 0) {
    const { logs, nextLogId } = appendLog(
      state,
      currentPlayer.color,
      currentPlayer.name,
      `Rolled ${roll} — no valid moves.`,
      'roll'
    );
    return {
      ...state,
      diceValue: roll,
      consecutiveSixes: newConsecutiveSixes,
      legalMoves: [],
      phase: 'no_moves',
      logs,
      nextLogId,
    };
  }

  const { logs, nextLogId } = appendLog(
    state,
    currentPlayer.color,
    currentPlayer.name,
    `Rolled ${roll}.`,
    'roll'
  );

  return {
    ...state,
    diceValue: roll,
    consecutiveSixes: newConsecutiveSixes,
    legalMoves,
    phase: 'selecting_move',
    logs,
    nextLogId,
  };
}

export function applyMove(
  state: GameState,
  tokenId: string
): { nextState: GameState; result: MoveResult | null } {
  if (state.phase !== 'selecting_move') {
    return { nextState: state, result: null };
  }

  const move = state.legalMoves.find((m) => m.tokenId === tokenId);
  if (!move) {
    return { nextState: state, result: null };
  }

  const nextPlayers = clonePlayers(state.players);
  const activePlayer = nextPlayers[state.currentPlayerIndex];
  const movingToken = activePlayer.tokens.find((t) => t.id === tokenId)!;

  movingToken.progress = move.toProgress;

  const capturedTokens: TokenState[] = [];
  if (move.capturedTokenIds.length > 0) {
    for (const p of nextPlayers) {
      for (const t of p.tokens) {
        if (move.capturedTokenIds.includes(t.id)) {
          capturedTokens.push({ ...t });
          t.progress = -1;
        }
      }
    }
  }

  // Check if activePlayer just finished all 4 tokens
  const allFinished = activePlayer.tokens.every(
    (t) => t.progress === FINISH_PROGRESS
  );
  let rankings = [...state.rankings];
  let winnerColor = state.winnerColor;
  let playerFinishedNow = false;
  let firstPlaceJustWon = false;

  if (allFinished && activePlayer.finishedRank === null) {
    playerFinishedNow = true;
    const rank = rankings.length + 1;
    activePlayer.finishedRank = rank;
    rankings.push(activePlayer.color);
    if (rank === 1) {
      winnerColor = activePlayer.color;
      firstPlaceJustWon = true;
    }
  }

  // Auto-assign last place if only 1 unfinished player remains
  const unfinishedPlayers = nextPlayers.filter((p) => p.finishedRank === null);
  let gameOverNow = false;

  if (unfinishedPlayers.length <= 1) {
    if (unfinishedPlayers.length === 1) {
      const lastPlayer = unfinishedPlayers[0];
      lastPlayer.finishedRank = rankings.length + 1;
      rankings.push(lastPlayer.color);
    }
    gameOverNow = true;
  }

  // Build descriptive log message
  let logMessage = '';
  let logKind: LogEntry['kind'] = 'move';
  const tokenNum = movingToken.index + 1;

  if (move.exitsYard) {
    logMessage = `Token #${tokenNum} exited the home yard.`;
  } else if (move.reachesFinish) {
    logMessage = `Token #${tokenNum} reached the finish triangle!`;
    logKind = 'finish';
  } else if (capturedTokens.length > 0) {
    const victims = capturedTokens
      .map((ct) => `${ct.color.toUpperCase()} #${ct.index + 1}`)
      .join(', ');
    logMessage = `Token #${tokenNum} captured ${victims}!`;
    logKind = 'capture';
  } else if (move.landsOnSafeZone) {
    logMessage = `Token #${tokenNum} landed on a safe zone.`;
  } else {
    logMessage = `Moved token #${tokenNum} by ${state.diceValue}.`;
  }

  let workingState: GameState = {
    ...state,
    players: nextPlayers,
    rankings,
    winnerColor,
  };

  let logUpdate = appendLog(
    workingState,
    activePlayer.color,
    activePlayer.name,
    logMessage,
    logKind
  );
  workingState = { ...workingState, ...logUpdate };

  if (playerFinishedNow) {
    const rankLabel =
      activePlayer.finishedRank === 1
        ? '1st place — Winner!'
        : activePlayer.finishedRank === 2
          ? '2nd place!'
          : `${activePlayer.finishedRank}rd place!`;
    logUpdate = appendLog(
      workingState,
      activePlayer.color,
      activePlayer.name,
      `All 4 tokens home! Finished in ${rankLabel}`,
      'finish'
    );
    workingState = { ...workingState, ...logUpdate };
  }

  // Determine next turn / phase
  let nextPhase: TurnPhase = 'awaiting_roll';
  let nextPlayerIndex = state.currentPlayerIndex;
  let nextConsecutiveSixes = state.consecutiveSixes;
  let nextTurnCount = state.turnCount;

  if (gameOverNow) {
    nextPhase = 'game_over';
  } else if (move.grantsBonusTurn && !playerFinishedNow) {
    // Player keeps turn for an extra roll
    nextPhase = 'awaiting_roll';
  } else {
    nextPlayerIndex = getNextActivePlayerIndex(
      nextPlayers,
      state.currentPlayerIndex
    );
    nextConsecutiveSixes = 0;
    nextTurnCount += 1;
    nextPhase = 'awaiting_roll';
  }

  const nextState: GameState = {
    ...workingState,
    currentPlayerIndex: nextPlayerIndex,
    phase: nextPhase,
    diceValue: null,
    consecutiveSixes: nextConsecutiveSixes,
    legalMoves: [],
    turnCount: nextTurnCount,
  };

  return {
    nextState,
    result: {
      move,
      capturedTokens,
      playerFinishedNow,
      gameOverNow,
      firstPlaceJustWon,
    },
  };
}

/**
 * Advances the turn after a 'no_moves' or 'turn_forfeit' pause.
 */
export function advanceTurn(state: GameState): GameState {
  if (state.phase !== 'no_moves' && state.phase !== 'turn_forfeit') {
    return state;
  }

  const nextPlayerIndex = getNextActivePlayerIndex(
    state.players,
    state.currentPlayerIndex
  );

  return {
    ...state,
    currentPlayerIndex: nextPlayerIndex,
    phase: 'awaiting_roll',
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    turnCount: state.turnCount + 1,
  };
}

/**
 * Checks whether an opponent token can reach `trackIndex` within 1..6 steps
 * without turning into its own home column first.
 */
function countThreatsBehind(
  players: PlayerState[],
  myColor: PlayerColor,
  targetTrackIndex: number
): number {
  let threats = 0;
  for (const p of players) {
    if (p.color === myColor) continue;
    for (const opp of p.tokens) {
      if (opp.progress < 0 || opp.progress > OUTER_TRACK_LAST_PROGRESS) {
        continue;
      }
      const oppTrack = getTrackIndex(p.color, opp.progress)!;
      const dist =
        (targetTrackIndex - oppTrack + OUTER_TRACK_LENGTH) % OUTER_TRACK_LENGTH;
      if (dist >= 1 && dist <= 6 && opp.progress + dist <= OUTER_TRACK_LAST_PROGRESS) {
        threats += 1;
      }
    }
  }
  return threats;
}

/**
 * Smart Bot Move Selection following exact priority tiers:
 * 1. Reaching the center finish triangle
 * 2. Capturing an opponent's token
 * 3. Exiting the home yard on a 6
 * 4. Moving a token onto a safe zone (or into safe home column)
 * 5. Advancing furthest along track / escaping danger (opponent 1..6 tiles behind)
 */
export function chooseBotMove(state: GameState): MoveOption | null {
  if (state.legalMoves.length === 0) return null;
  if (state.legalMoves.length === 1) return state.legalMoves[0];

  const currentPlayer = getCurrentPlayer(state);
  let bestMove = state.legalMoves[0];
  let bestScore = -Infinity;

  for (const move of state.legalMoves) {
    let score = 0;

    // Tier 1: Finish triangle
    if (move.reachesFinish) {
      score += 100_000;
    }

    // Tier 2: Capture opponent token(s)
    if (move.capturedTokenIds.length > 0) {
      score += 50_000 + move.capturedTokenIds.length * 5_000;
    }

    // Tier 3: Exit home yard on a 6
    if (move.exitsYard) {
      score += 25_000;
    }

    // Tier 4: Move onto a safe zone (or enter private home column)
    if (move.landsOnSafeZone) {
      score += 12_000;
    } else if (move.entersHomeColumn) {
      score += 10_000;
    }

    // Tier 5: Escape danger + advance furthest token
    const currentTrackIdx =
      move.fromProgress >= 0 && move.fromProgress <= OUTER_TRACK_LAST_PROGRESS
        ? getTrackIndex(currentPlayer.color, move.fromProgress)
        : null;
    const currentlySafe =
      currentTrackIdx !== null && isSafeTrackIndex(currentTrackIdx);

    if (currentTrackIdx !== null && !currentlySafe) {
      const threatsNow = countThreatsBehind(
        state.players,
        currentPlayer.color,
        currentTrackIdx
      );
      if (threatsNow > 0) {
        // Escaping immediate danger
        score += 4_000 * threatsNow;
      }
    }

    // Slight caution if landing on a non-safe square with an opponent 1..6 behind
    if (move.targetTrackIndex !== null && !move.landsOnSafeZone) {
      const futureThreats = countThreatsBehind(
        state.players,
        currentPlayer.color,
        move.targetTrackIndex
      );
      score -= futureThreats * 2_000;
    }

    // Slight preference to keep a token on a safe zone if another token can advance cleanly
    if (currentlySafe && !move.landsOnSafeZone && !move.entersHomeColumn) {
      score -= 800;
    }

    // Advance furthest along the track
    score += move.toProgress * 50;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}
