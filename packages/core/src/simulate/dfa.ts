// packages/core/src/simulate/dfa.ts

import type { DFA } from "../models/dfa";
import { HaltReason, Move, StepType } from "./types";

/**
 * One step of a DFA simulation. `index` is the position in the input:
 * the symbol being read for a move, or the position where the run stopped
 * for a halt.
 */
export type DfaStep =
  | { type: StepType.START; state: string; index: 0 }
  | {
      type: StepType.MOVE;
      from: string;
      to: string;
      symbol: string;
      index: number;
    }
  | {
      type: StepType.HALT;
      state: string;
      index: number;
      accepted: boolean;
      reason: HaltReason;
    };

/**
 * Simulates a DFA on the input, one step at a time. Yields a start step,
 * then a move step per consumed symbol, and finally
 * exactly one halt step. The run halts early on a symbol outside the alphabet
 * or on a missing transition.
 *
 * @param dfa - A valid automaton (see `validateDfa`).
 * @param input - The input word, already split into symbols.
 * @returns A generator of simulation steps.
 */
export function* simulateDfa(
  dfa: DFA,
  input: readonly string[],
): Generator<DfaStep> {
  const alphabet = new Set(dfa.alphabet);
  let current_state = dfa.start;

  // Yield the start step
  yield {
    type: StepType.START,
    state: current_state,
    index: 0,
  };

  for (let current_index = 0; current_index < input.length; current_index++) {
    const current_symbol = input[current_index];

    // Check if the current symbol of the input is valid
    if (!alphabet.has(current_symbol)) {
      yield {
        type: StepType.HALT,
        state: current_state,
        index: current_index,
        accepted: false,
        reason: HaltReason.INVALID_SYMBOL,
      };
      return;
    }

    // Check if there are some transitions for the current symbol and the current state
    const next_state = dfa.transitions.get(current_state)?.get(current_symbol);
    if (next_state === undefined) {
      yield {
        type: StepType.HALT,
        state: current_state,
        index: current_index,
        accepted: false,
        reason: HaltReason.NO_TRANSITION,
      };
      return;
    }

    // Valid transition
    yield {
      type: StepType.MOVE,
      from: current_state,
      to: next_state,
      symbol: current_symbol,
      index: current_index,
    };

    current_state = next_state;
  }

  const accepted = dfa.accept.has(current_state);
  yield {
    type: StepType.HALT,
    state: current_state,
    index: input.length,
    accepted,
    reason: accepted ? HaltReason.ACCEPTED : HaltReason.NON_ACCEPTING,
  };
}

/**
 * Runs a DFA on the input to completion.
 *
 * @param dfa - A valid automaton (see `validateDfa`).
 * @param input - The input word, already split into symbols.
 * @returns `true` if the DFA accepts the input, otherwise `false`.
 */
export function runDfa(dfa: DFA, input: readonly string[]): boolean {
  let state = dfa.start;

  for (const symbol of input) {
    const next = dfa.transitions.get(state)?.get(symbol);
    if (next === undefined) return false;
    state = next;
  }

  return dfa.accept.has(state);
}

/**
 * Finds the path of a DFA run on the input, if it exists.
 * 
 * @param dfa - A valid automaton (see `validateDfa`).
 * @param input - The input word, already split into symbols.
 * @returns The moves of an accepting run, or `null` if the input is rejected.
 * */
export function findDfaPath(dfa: DFA, input: readonly string[]): Move[] | null {
  const path: Move[] = [];
  let state = dfa.start;
  for (const symbol of input) {
    const next = dfa.transitions.get(state)?.get(symbol);
    if (next === undefined) return null;
    path.push({ from: state, to: next, symbol });
    state = next;
  }
  return dfa.accept.has(state) ? path : null;
}
