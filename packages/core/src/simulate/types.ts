// packages/core/src/simulate/types.ts

/** Data model for a transition in simulation */
export interface Move {
  from: string;
  to: string;
  symbol: string;
}

/** Data model for why a simulation halted. */
export enum HaltReason {
  ACCEPTED = "accepted",
  NON_ACCEPTING = "non-accepting",
  NO_TRANSITION = "no-transition",
  INVALID_SYMBOL = "invalid-symbol",
}

/** Data model for the type of a simulation step. */
export enum StepType {
  START = "start",
  MOVE = "move",
  HALT = "halt",
}