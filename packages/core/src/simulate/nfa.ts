// packages/core/src/simulate/nfa.ts

import { EPSILON, type NFA } from "../models/nfa";
import { epsilonClosure } from "../algorithms/epsilon-closure";
import { HaltReason, Move, StepType } from "./types";

/**
 * One step of an NFA simulation. `index` is the position in the input:
 * the symbol being read for a move, or the position where the run stopped
 * for a halt.
 */
export type NfaStep =
  | { type: StepType.START; states: Set<string>; moves: Move[]; index: 0 }
  | {
      type: StepType.MOVE;
      from: Set<string>;
      to: Set<string>;
      moves: Move[];
      symbol: string;
      index: number;
    }
  | {
      type: StepType.HALT;
      states: Set<string>;
      index: number;
      accepted: boolean;
      reason: HaltReason;
    };

/**
 * Returns all transitions from the given states on the given symbol.
 *
 * @param nfa - The automaton whose transitions are followed.
 * @param states - The states to start from.
 * @param symbol - The symbol to follow transitions on.
 * @returns An array of transitions.
 */
function movesOn(nfa: NFA, states: Set<string>, symbol: string): Move[] {
  return [...states].flatMap((from) =>
    [...(nfa.transitions.get(from)?.get(symbol) ?? [])].map((to) => ({
      from,
      to,
      symbol,
    })),
  );
}

/**
 * Simulates an NFA on the input, one step at a time. Yields a start step,
 * then a move step per consumed symbol, and finally
 * exactly one halt step. The run halts early on a symbol outside the alphabet
 * or on a missing transition.
 *
 * @param nfa - A valid automaton (see `validateNfa`).
 * @param input - The input word, already split into symbols.
 * @returns A generator of simulation steps.
 */
export function* simulateNfa(
  nfa: NFA,
  input: readonly string[],
): Generator<NfaStep> {
  const alphabet = new Set(nfa.alphabet);
  let current = epsilonClosure(nfa, [nfa.start]);

  // Yield the start step - includes all ε-closure moves
  yield {
    type: StepType.START,
    states: current,
    moves: movesOn(nfa, current, EPSILON),
    index: 0,
  };

  for (let index = 0; index < input.length; index++) {
    const symbol = input[index];

    // Check if the current symbol of the input is valid
    if (!alphabet.has(symbol)) {
      yield {
        type: StepType.HALT,
        states: current,
        index,
        accepted: false,
        reason: HaltReason.INVALID_SYMBOL,
      };
      return;
    }

    // Get all transitions from the current states on the current symbol
    const symbolMoves = movesOn(nfa, current, symbol);

    // If there are no transitions for the current symbol, halt the simulation
    if (symbolMoves.length === 0) {
      yield {
        type: StepType.HALT,
        states: current,
        index,
        accepted: false,
        reason: HaltReason.NO_TRANSITION,
      };
      return;
    }

    // Compute the ε-closure of the target states of the transitions
    const next = epsilonClosure(
      nfa,
      symbolMoves.map((m) => m.to),
    );

    // Yield the move step - includes all ε-closure moves
    const moves = [...symbolMoves, ...movesOn(nfa, next, EPSILON)];
    yield {
      type: StepType.MOVE,
      from: current,
      to: next,
      moves,
      symbol,
      index,
    };
    current = next;
  }

  // Check if the current states include any accepting state
  const accepted = [...current].some((q) => nfa.accept.has(q));
  yield {
    type: StepType.HALT,
    states: current,
    index: input.length,
    accepted,
    reason: accepted ? HaltReason.ACCEPTED : HaltReason.NON_ACCEPTING,
  };
}

/**
 * Runs an NFA on the input and returns whether it accepts the input.
 * 
 * @param nfa - A valid automaton (see `validateNfa`).
 * @param input - The input word, already split into symbols.
 * @returns `true` if the NFA accepts the input, `false` otherwise.
 */
export function runNfa(nfa: NFA, input: readonly string[]): boolean {
  let current = epsilonClosure(nfa, [nfa.start]);

  for (const symbol of input) {
    const next = new Set<string>();
    for (const q of current) {
      for (const p of nfa.transitions.get(q)?.get(symbol) ?? []) next.add(p);
    }
    if (next.size === 0) return false;
    current = epsilonClosure(nfa, next);
  }

  return [...current].some((q) => nfa.accept.has(q));
}

/**
 * Finds the path of an NFA run on the input, if it exists.
 * 
 * @param nfa - A valid automaton (see `validateNfa`).
 * @param input - The input word, already split into symbols.
 * @returns The moves of an accepting run, or `null` if the input is rejected.
 */
export function findNfaPath(nfa: NFA, input: readonly string[]): Move[] | null {
  type Node = { state: string; pos: number; parent?: Node; move?: Move };

  const seen = Array.from({ length: input.length + 1 }, () => new Set<string>());
  seen[0].add(nfa.start);
  const queue: Node[] = [{ state: nfa.start, pos: 0 }];

  for (const node of queue) {
    if (node.pos === input.length && nfa.accept.has(node.state)) {
      const path: Move[] = [];
      for (let n = node; n.parent; n = n.parent) path.push(n.move!);
      return path.reverse();
    }

    const symbols = node.pos < input.length ? [EPSILON, input[node.pos]] : [EPSILON];
    for (const symbol of symbols) {
      const pos = symbol === EPSILON ? node.pos : node.pos + 1;
      for (const to of nfa.transitions.get(node.state)?.get(symbol) ?? []) {
        if (seen[pos].has(to)) continue;
        seen[pos].add(to);
        queue.push({ state: to, pos, parent: node, move: { from: node.state, to, symbol } });
      }
    }
  }
  return null;
}