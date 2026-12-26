// packages/core/src/index.ts

/**
 * Public API of `@schismata/core`.
 * Anything not exported from here is an internal implementation detail.
 *
 * @packageDocumentation
 */

// General utilities
export * from "./simulate/types";
export * from "./simulate/tokenize";

// DFA utilities
export * from "./models/dfa";
export * from "./simulate/dfa";

// NFA utilities
export * from "./models/nfa";
export * from "./simulate/nfa";