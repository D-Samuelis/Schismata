// packages/core/src/algorithms/epsilon-closure.ts

import { EPSILON, type NFA } from "../models/nfa";

/**
 * Computes the ε-closure of a set of states: the states themselves plus every
 * state reachable from them using ε-transitions only.
 *
 * @param nfa - The automaton whose ε-transitions are followed.
 * @param states - The states to start from.
 * @returns A new set containing the closure.
 */
export function epsilonClosure(nfa: NFA, states: Iterable<string>): Set<string> {
  const closure = new Set<string>(states);
  const stack = [...closure];

  while (stack.length > 0) {
    const state = stack.pop()!;
    const nextStates = nfa.transitions.get(state)?.get(EPSILON);
    if (!nextStates) continue;

    for (const next of nextStates) {
      if (!closure.has(next)) {
        closure.add(next);
        stack.push(next);
      }
    }
  }

  return closure;
}