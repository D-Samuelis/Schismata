// packages/core/src/models/dfa.ts

import { isSingleSymbol } from "../simulate/tokenize";

/**
 * A deterministic finite automaton, the 5-tuple M = (Q, Σ, δ, q₀, F).
 *
 * δ may be partial: a missing transition causes the input to be rejected.
 */
export interface DFA {
  /** Q: the states of the automaton. */
  states: string[];

  /** Σ: the input alphabet. Each symbol is a single NFC-normalized character. */
  alphabet: string[];

  /** δ: the transition function, stored as from-state → (symbol → to-state). */
  transitions: Map<string, Map<string, string>>;

  /** q₀: the start state. */
  start: string;

  /** F: the accepting states. */
  accept: Set<string>;
}

/**
 * Checks that a DFA is well formed: the start state and all accepting states
 * belong to Q, and every transition uses known states and symbols from Σ.
 *
 * Completeness is not required; see {@link isComplete}.
 *
 * @param dfa - The automaton to validate.
 * @returns A list of error messages, empty if no problems were found.
 */
export function validateDfa(dfa: DFA): string[] {
  const errors: string[] = [];
  const states = new Set(dfa.states);
  const alphabet = new Set(dfa.alphabet);

  // Check if start state belongs to Q of the automaton
  if (!states.has(dfa.start)) {
    errors.push(`Start state "${dfa.start}" is not a state of the automaton.`);
  }

  // Check if accepting states belong to F of the automaton
  for (const q of dfa.accept) {
    if (!states.has(q))
      errors.push(`Accepting state "${q}" is not a state of the automaton.`);
  }

  // Rejects EPSILON in the alphabet, since "" is not a single symbol
  for (const a of dfa.alphabet) {
    if (!isSingleSymbol(a) || a !== a.normalize("NFC")) {
      errors.push(
        `Alphabet symbol "${a}" must be a single NFC-normalized character.`,
      );
    }
  }

  // Check if all the transitions between states are valid
  for (const [from, row] of dfa.transitions) {
    if (!states.has(from))
      errors.push(`Transition from unknown state "${from}".`);
    for (const [symbol, to] of row) {
      if (!alphabet.has(symbol))
        errors.push(
          `Symbol "${symbol}" (from "${from}") is not in the alphabet.`,
        );
      if (!states.has(to))
        errors.push(
          `Transition from "${from}" on "${symbol}" targets unknown state "${to}".`,
        );
    }
  }
  return errors;
}

/**
 * Checks whether δ is total, i.e. every state has a transition for every
 * symbol of the alphabet. Transition targets are not validated.
 *
 * @param dfa - The automaton to check.
 * @returns `true` if no (state, symbol) pair is missing a transition.
 */
export function isComplete(dfa: DFA): boolean {
  return dfa.states.every((q) =>
    dfa.alphabet.every((a) => dfa.transitions.get(q)?.has(a)),
  );
}
