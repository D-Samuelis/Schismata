// packages/core/src/simulate/dfa.ts

import { DFA } from "../models/dfa";

// Data model for the halting reson
export enum HaltReason {
  ACCEPTED,
  NON_ACCEPTING,
  NO_TRANSITION,
  INVALID_SYMBOL,
}

// Data model for the move type
export enum StepType {
  START,
  MOVE,
  HALT,
}

// Data model for a single DFA step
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
 * Function splits the input into an array of symbols.
 * @param input
 */
export function tokenize(input: string): string[] {
  return [""];
}

/**
 *
 * @param dfa
 * @param input
 */
export function* simulateDfa(
  dfa: DFA,
  input: readonly string[],
): Generator<DfaStep> {
  const alphabet = new Set(dfa.alphabet);
  let current_state = dfa.start;

  yield { type: StepType.START, state: current_state, index: 0 };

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

    const next_state = dfa.transitions.get(current_state)?.get(current_symbol);
    // Check if there are some transitions for the current symbol and the current state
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
 *
 * @param dfa
 * @param input
 */
export function runDfa(dfa: DFA, input: readonly string[]): boolean {
  let last: DfaStep | undefined;
  for (const step of simulateDfa(dfa, input)) last = step;
  return last?.type === StepType.HALT && last.accepted;
}
