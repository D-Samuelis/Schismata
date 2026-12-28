// packages/core/src/models/nfa.ts

import { isSingleSymbol } from "../simulate/tokenize";

/** Marks an ε-transition. It can't collide with a symbol. */
export const EPSILON = "";

/**
 * A nondeterministic finite automaton, the 5-tuple M = (Q, Σ, δ, q₀, F).
 * δ may be partial: a missing transition causes the input to be rejected.
 */
export interface NFA {
  /** Q: the states of the automaton. */
  states: string[];

  /** Σ: the input alphabet. Each symbol is a single NFC-normalized character. Does not contain ε. */
  alphabet: string[];

  /** δ: the transition function, stored as <from-state, <symbol, set of reachable states>>. */
  transitions: Map<string, Map<string, Set<string>>>;

  /** q₀: the start state. */
  start: string;

  /** F: the accepting states. */
  accept: Set<string>;
}

/**
 * Checks that an NFA is well formed: the start state and all accepting states
 * belong to Q, every alphabet symbol is a single NFC-normalized character, and
 * every transition uses known states and either ε or a symbol from Σ.
 *
 * @param nfa - The automaton to validate.
 * @returns A list of error messages, empty if no problems were found.
 */
export function validateNfa(nfa: NFA): string[] {
  const errors: string[] = [];
  const states = new Set(nfa.states);
  const alphabet = new Set(nfa.alphabet);

  if (!states.has(nfa.start)) {
    errors.push(`Start state "${nfa.start}" is not a state of the automaton.`);
  }

  for (const q of nfa.accept) {
    if (!states.has(q))
      errors.push(`Accepting state "${q}" is not a state of the automaton.`);
  }

  // Rejects EPSILON in the alphabet, since "" is not a single symbol
  for (const a of nfa.alphabet) {
    if (!isSingleSymbol(a) || a !== a.normalize("NFC")) {
      errors.push(
        `Alphabet symbol "${a}" must be a single NFC-normalized character.`,
      );
    }
  }

  for (const [from, row] of nfa.transitions) {
    if (!states.has(from))
      errors.push(`Transition from unknown state "${from}".`);
    for (const [symbol, targets] of row) {
      if (symbol !== EPSILON && !alphabet.has(symbol)) {
        errors.push(
          `Symbol "${symbol}" (from "${from}") is not in the alphabet.`,
        );
      }
      for (const to of targets) {
        if (!states.has(to))
          errors.push(
            `Transition from "${from}" on "${symbol}" targets unknown state "${to}".`,
          );
      }
    }
  }
  return errors;
}
