// apps/web/src/simulation/frames.ts

import { StepType, simulateDfa, simulateNfa, tokenizeChars,
         type DFA, type Move, type NFA } from "@schismata/core";

export interface Frame {
  states: string[];
  moves: Move[];
  position: number;
  accepted?: boolean; // last frame only
}

export function dfaFrames(dfa: DFA, input: string): Frame[] {
  return Array.from(simulateDfa(dfa, tokenizeChars(input)), (s): Frame => {
    if (s.type === StepType.START) return { states: [s.state], moves: [], position: 0 };
    if (s.type === StepType.MOVE) return { states: [s.to], moves: [s], position: s.index + 1 };
    return { states: [s.state], moves: [], position: s.index, accepted: s.accepted };
  });
}

export function nfaFrames(nfa: NFA, input: string): Frame[] {
  return Array.from(simulateNfa(nfa, tokenizeChars(input)), (s): Frame => {
    if (s.type === StepType.START) return { states: [...s.states], moves: s.moves, position: 0 };
    if (s.type === StepType.MOVE) return { states: [...s.to], moves: s.moves, position: s.index + 1 };
    return { states: [...s.states], moves: [], position: s.index, accepted: s.accepted };
  });
}
