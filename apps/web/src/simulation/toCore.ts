// apps/web/src/simulation/toCore.ts

import { EPSILON, validateDfa, validateNfa, type DFA, type NFA } from "@schismata/core";
import type { AutomatonState, AutomatonTransition } from "../types/automaton";

export interface Graph {
  states: AutomatonState[];
  transitions: AutomatonTransition[];
  startState?: string;
  alphabet?: string[];
}

/** How ε is written in the editor. */
export const EPSILON_LABEL = "ε";

export const toSymbol = (read: string) =>
  read === EPSILON_LABEL ? EPSILON : read.normalize("NFC");

type Result<T> = { ok: true; automaton: T } | { ok: false; errors: string[] };

const result = <T>(automaton: T, errors: string[]): Result<T> =>
  errors.length ? { ok: false, errors } : { ok: true, automaton };

export function toNfa(graph: Graph): Result<NFA> {
  if (!graph.startState) return { ok: false, errors: ["No start state is set."] };
  const transitions: NFA["transitions"] = new Map();
  const alphabet = new Set<string>(graph.alphabet);
  const errors: string[] = [];

  for (const { source, target, reads } of graph.transitions) {
    if (!reads[0]) {
      errors.push(`Transition ${source} → ${target} has no symbol.`);
      continue;
    }
    const symbol = toSymbol(reads[0]);
    if (symbol !== EPSILON) alphabet.add(symbol);
    const row = transitions.get(source) ?? new Map<string, Set<string>>();
    transitions.set(source, row.set(symbol, (row.get(symbol) ?? new Set<string>()).add(target)));
  }

  const nfa: NFA = {
    states: graph.states.map((s) => s.id),
    alphabet: [...alphabet],
    transitions,
    start: graph.startState,
    accept: new Set(graph.states.filter((s) => s.accept).map((s) => s.id)),
  };
  return result(nfa, [...errors, ...validateNfa(nfa)]);
}

export function toDfa(graph: Graph): Result<DFA> {
  const parsed = toNfa(graph);
  if (!parsed.ok) return parsed;
  const transitions: DFA["transitions"] = new Map();
  const errors: string[] = [];

  for (const [from, row] of parsed.automaton.transitions) {
    const single = new Map<string, string>();
    for (const [symbol, targets] of row) {
      const [to, ...rest] = targets;
      if (symbol === EPSILON) errors.push(`State "${from}" has an ε-transition.`);
      else if (rest.length) errors.push(`State "${from}" has several transitions on "${symbol}".`);
      else single.set(symbol, to);
    }
    transitions.set(from, single);
  }
  const dfa: DFA = { ...parsed.automaton, transitions };
  return result(dfa, [...errors, ...validateDfa(dfa)]);
}
