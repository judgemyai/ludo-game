import { describe, expect, it } from 'vitest';
import {
  FINISH_PROGRESS,
  HOME_COLUMNS,
  OUTER_TRACK,
  SAFE_TRACK_INDICES,
  START_TRACK_INDEX,
  getTrackIndex,
} from './boardMap';
import {
  advanceTurn,
  applyMove,
  chooseBotMove,
  createInitialState,
  rollDice,
} from './ludoEngine';

describe('boardMap integrity', () => {
  it('has 52 unique outer track coordinates inside the 15x15 grid', () => {
    expect(OUTER_TRACK).toHaveLength(52);
    const seen = new Set<string>();
    for (const [r, c] of OUTER_TRACK) {
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(15);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThan(15);
      const key = `${r},${c}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it('has 8 safe squares and 5-tile non-overlapping home columns', () => {
    expect(SAFE_TRACK_INDICES.size).toBe(8);
    const outerSet = new Set(OUTER_TRACK.map(([r, c]) => `${r},${c}`));
    for (const color of ['red', 'green', 'yellow', 'blue'] as const) {
      expect(HOME_COLUMNS[color]).toHaveLength(5);
      for (const [r, c] of HOME_COLUMNS[color]) {
        expect(outerSet.has(`${r},${c}`)).toBe(false);
      }
      expect(SAFE_TRACK_INDICES.has(START_TRACK_INDEX[color])).toBe(true);
    }
  });
});

describe('ludoEngine core rules', () => {
  it('requires a 6 to exit the home yard and grants no_moves otherwise', () => {
    let state = createInitialState([
      { color: 'red', name: 'P1', type: 'human' },
      { color: 'yellow', name: 'P2', type: 'human' },
    ]);

    state = rollDice(state, 4);
    expect(state.phase).toBe('no_moves');
    expect(state.legalMoves).toHaveLength(0);

    state = advanceTurn(state);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.phase).toBe('awaiting_roll');

    state = rollDice(state, 6);
    expect(state.phase).toBe('selecting_move');
    expect(state.legalMoves).toHaveLength(4);
    expect(state.legalMoves.every((m) => m.exitsYard && m.toProgress === 0)).toBe(
      true
    );
  });

  it('grants bonus turn on rolling 6, capturing, and reaching finish', () => {
    let state = createInitialState([
      { color: 'red', name: 'Red', type: 'human' },
      { color: 'green', name: 'Green', type: 'human' },
    ]);

    // Roll 6 -> bonus turn
    state = rollDice(state, 6);
    let res = applyMove(state, 'red-0');
    state = res.nextState;
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe('awaiting_roll');

    // Roll 3 -> moves to 3, no bonus -> turn passes
    state = rollDice(state, 3);
    res = applyMove(state, 'red-0');
    state = res.nextState;
    expect(state.currentPlayerIndex).toBe(1);

    // Put green-0 on track index 5 (so red-0 at 3 + 2 = 5 captures it)
    state.players[1].tokens[0].progress = 44; // (13 + 44) % 52 = 5
    state.currentPlayerIndex = 0;
    state = rollDice(state, 2);
    res = applyMove(state, 'red-0');
    state = res.nextState;
    expect(res.result?.capturedTokens).toHaveLength(1);
    expect(state.players[1].tokens[0].progress).toBe(-1);
    expect(state.currentPlayerIndex).toBe(0); // bonus turn on capture

    // Move red-0 to progress 54 and roll 2 to finish -> bonus turn
    state.players[0].tokens[0].progress = 54;
    state = rollDice(state, 2);
    res = applyMove(state, 'red-0');
    state = res.nextState;
    expect(state.players[0].tokens[0].progress).toBe(FINISH_PROGRESS);
    expect(state.currentPlayerIndex).toBe(0); // bonus turn on finish
  });

  it('forfeits turn on three consecutive 6s', () => {
    let state = createInitialState([
      { color: 'red', name: 'Red', type: 'human' },
      { color: 'yellow', name: 'Yellow', type: 'human' },
    ]);

    state = rollDice(state, 6);
    state = applyMove(state, 'red-0').nextState;
    expect(state.consecutiveSixes).toBe(1);

    state = rollDice(state, 6);
    state = applyMove(state, 'red-1').nextState;
    expect(state.consecutiveSixes).toBe(2);

    state = rollDice(state, 6);
    expect(state.phase).toBe('turn_forfeit');
    expect(state.legalMoves).toHaveLength(0);

    state = advanceTurn(state);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.consecutiveSixes).toBe(0);
    expect(state.phase).toBe('awaiting_roll');
  });

  it('allows coexistence on safe squares without capturing', () => {
    const state = createInitialState([
      { color: 'red', name: 'Red', type: 'human' },
      { color: 'blue', name: 'Blue', type: 'human' },
    ]);

    // Track index 8 is a starred safe zone.
    // Blue starts at 39: (39 + 21) % 52 = 8
    state.players[1].tokens[0].progress = 21;
    expect(getTrackIndex('blue', 21)).toBe(8);

    // Red starts at 0: progress 5 -> +3 lands on 8
    state.players[0].tokens[0].progress = 5;
    const rolled = rollDice(state, 3);
    const { nextState, result } = applyMove(rolled, 'red-0');

    expect(result?.capturedTokens).toHaveLength(0);
    expect(nextState.players[1].tokens[0].progress).toBe(21);
    expect(nextState.players[0].tokens[0].progress).toBe(8);
  });

  it('requires exact roll to enter the finish triangle', () => {
    let state = createInitialState([
      { color: 'red', name: 'Red', type: 'human' },
      { color: 'yellow', name: 'Yellow', type: 'human' },
    ]);
    state.players[0].tokens[0].progress = 54; // needs 2 to reach 56

    state = rollDice(state, 4);
    expect(state.phase).toBe('no_moves');
    expect(state.legalMoves).toHaveLength(0);

    state = advanceTurn(state);
    state.currentPlayerIndex = 0;
    state = rollDice(state, 2);
    expect(state.phase).toBe('selecting_move');
    expect(state.legalMoves[0].reachesFinish).toBe(true);
  });

  it('tracks winner and subsequent placements in 3-player mode', () => {
    let state = createInitialState([
      { color: 'red', name: 'Red', type: 'human' },
      { color: 'green', name: 'Green', type: 'human' },
      { color: 'yellow', name: 'Yellow', type: 'human' },
    ]);

    // Red has 3 finished and 1 at progress 55
    state.players[0].tokens[0].progress = 56;
    state.players[0].tokens[1].progress = 56;
    state.players[0].tokens[2].progress = 56;
    state.players[0].tokens[3].progress = 55;

    state = rollDice(state, 1);
    const res1 = applyMove(state, 'red-3');
    state = res1.nextState;
    expect(res1.result?.firstPlaceJustWon).toBe(true);
    expect(state.winnerColor).toBe('red');
    expect(state.rankings).toEqual(['red']);
    expect(state.phase).toBe('awaiting_roll');
    expect(state.currentPlayerIndex).toBe(1); // passes to Green

    // Green finishes 2nd -> Yellow automatically assigned 3rd -> game_over
    state.players[1].tokens[0].progress = 56;
    state.players[1].tokens[1].progress = 56;
    state.players[1].tokens[2].progress = 56;
    state.players[1].tokens[3].progress = 54;
    state = rollDice(state, 2);
    const res2 = applyMove(state, 'green-3');
    state = res2.nextState;
    expect(res2.result?.gameOverNow).toBe(true);
    expect(state.phase).toBe('game_over');
    expect(state.rankings).toEqual(['red', 'green', 'yellow']);
  });

  it('smart bot prioritizes finish > capture > yard exit > safe zone > advance', () => {
    let state = createInitialState([
      { color: 'red', name: 'Bot', type: 'bot' },
      { color: 'green', name: 'Opp', type: 'human' },
    ]);

    // Setup: red-0 can finish (54+2), red-1 can capture green-0 at 5 (3+2), red-2 can land on safe 8 (6+2)
    state.players[0].tokens[0].progress = 54;
    state.players[0].tokens[1].progress = 3;
    state.players[0].tokens[2].progress = 6;
    state.players[1].tokens[0].progress = 44; // track 5

    state = rollDice(state, 2);
    expect(chooseBotMove(state)?.tokenId).toBe('red-0'); // Finish wins

    // Now put red-0 already finished; capture should beat safe zone
    state = createInitialState([
      { color: 'red', name: 'Bot', type: 'bot' },
      { color: 'green', name: 'Opp', type: 'human' },
    ]);
    state.players[0].tokens[0].progress = 56;
    state.players[0].tokens[1].progress = 3; // captures at 5
    state.players[0].tokens[2].progress = 6; // safe zone at 8
    state.players[1].tokens[0].progress = 44; // track 5

    state = rollDice(state, 2);
    expect(chooseBotMove(state)?.tokenId).toBe('red-1');

    // On a 6, exiting yard beats moving onto safe zone
    state = createInitialState([
      { color: 'red', name: 'Bot', type: 'bot' },
      { color: 'green', name: 'Opp', type: 'human' },
    ]);
    state.players[0].tokens[0].progress = -1; // yard exit
    state.players[0].tokens[1].progress = 2; // 2+6 = 8 (safe zone)
    state = rollDice(state, 6);
    expect(chooseBotMove(state)?.tokenId).toBe('red-0');
  });
});
