// packages/core/src/models/dfa.ts

/**
 * Data model of a DFA, based on the 5-tuple M = (Q, Σ, δ, q_0, F)
 */
export interface DFA {
  // An array of states of the automaton; Q in 5-tuple M
  states: string[];
  // An array of valid transition symbols of the automaton; Σ in 5-tuple M
  alphabet: string[];
  // A map of transitions of the automaton, where each entry is <symbol from the alphabet, <from state, to state>>; δ in in 5-tuple M
  transitions: Map<string, Map<string, string>>;
  // Starting state of the automaton; q_0 in 5-tuple M
  start: string;
  // An array of accepting states of the automaton; F in 5-tuple M
  accept: Set<string>;
}

/**
 * Checks for DFA malformation. If the model 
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
    if (!states.has(q)) errors.push(`Accepting state "${q}" is not a state of the automaton.`);
  }

  // Check if all the transitions between states are valid
  for (const [from, row] of dfa.transitions) {
    if (!states.has(from)) errors.push(`Transition from unknown state "${from}".`);
    for (const [symbol, to] of row) {
      if (!alphabet.has(symbol)) errors.push(`Symbol "${symbol}" (from "${from}") is not in the alphabet.`);
      if (!states.has(to)) errors.push(`Transition from "${from}" on "${symbol}" targets unknown state "${to}".`);
    }
  }
  return errors;
}

/**
 * Check if the DFA is complete, meaning there is a transition between each pair of states
 */
export function isComplete(dfa: DFA): boolean {
  return dfa.states.every((q) =>
    dfa.alphabet.every((a) => dfa.transitions.get(q)?.has(a)),
  );
}