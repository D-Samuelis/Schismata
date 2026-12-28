// apps/web/src/store/createAutomatonStore.ts

import { create } from "zustand";
import { devtools, persist, createJSONStorage } from "zustand/middleware";
import { shallow } from "zustand/shallow";
import { temporal } from "zundo";
import type {
  AutomatonState,
  AutomatonTransition,
  TapeDirection,
} from "../types/automaton";
import { BLANK_SYMBOL } from "../types/automaton";

export interface AutomatonStore {
  speed: number;
  startState?: string;
  states: AutomatonState[];
  transitions: AutomatonTransition[];
  /** Symbols declared in the definition, used or not. */
  alphabet: string[];
  tapeCount: number;
  tapes: string[][];
  heads: number[];
  input: string;
  transitionCounter: number;

  addState: (id: string, position: { x: number; y: number }) => void;
  moveState: (id: string, position: { x: number; y: number }) => void;
  toggleAccept: (id: string) => void;
  renameState: (oldId: string, newId: string) => void;
  /** Without `fields` the user is asked via prompt() (graph drag-to-connect); with
   *  `fields` the transition is created exactly as given (table's "new transition" row). */
  addTransition: (
    source: string,
    target: string,
    fields?: { reads: string[]; writes?: string[]; moves?: TapeDirection[] },
  ) => void;
  updateTransition: (id: string, patch: Partial<AutomatonTransition>) => void;
  deleteElement: (id: string) => void;
  loadGraph: (graph: {
    states: AutomatonState[];
    transitions: AutomatonTransition[];
    startState?: string;
    alphabet?: string[];
  }) => void;
  setStartState: (id?: string) => void;
  setTapeCount: (n: number) => void;
  setTapeContent: (tapeIndex: number, value: string) => void;
  setInput: (value: string) => void;
  setSpeed: (speed: number) => void;
}

// Finite automata only: typing "eps" (or "epsilon") gives ε.
const toRead = (r: string) => (/^(eps|epsilon)$/i.test(r.trim()) ? "ε" : r);

function resized<T>(arr: T[] | undefined, n: number, fill: T): T[] {
  const base = arr ?? [];
  if (base.length === n) return base;
  return Array.from({ length: n }, (_, i) => base[i] ?? fill);
}

export function createAutomatonStore(name: string, initialTapeCount: number) {
  const useStore = create<AutomatonStore>()(
    devtools(
      persist(
        temporal(
          (set, get) => ({
            speed: 5,
            startState: undefined,
            states: [],
            transitions: [],
            alphabet: [],
            tapeCount: initialTapeCount,
            tapes: Array.from({ length: initialTapeCount }, () => []),
            heads: Array(initialTapeCount).fill(0),
            input: "",
            transitionCounter: 0,

            addState: (id, position) =>
              set((s) => ({
                states: [...s.states, { id, x: position.x, y: position.y }],
              })),

            moveState: (id, position) =>
              set((s) => ({
                states: s.states.map((st) =>
                  st.id === id ? { ...st, x: position.x, y: position.y } : st,
                ),
              })),

            toggleAccept: (id) =>
              set((s) => ({
                states: s.states.map((st) =>
                  st.id === id ? { ...st, accept: !st.accept } : st,
                ),
              })),

            renameState: (oldId, newId) =>
              set((s) => ({
                states: s.states.map((st) =>
                  st.id === oldId ? { ...st, id: newId } : st,
                ),
                transitions: s.transitions.map((t) => ({
                  ...t,
                  source: t.source === oldId ? newId : t.source,
                  target: t.target === oldId ? newId : t.target,
                })),
                startState: s.startState === oldId ? newId : s.startState,
              })),

            addTransition: (source, target, fields) => {
              const { tapeCount, transitionCounter } = get();
              const id = `t${transitionCounter}`;
              if (fields) {
                set((s) => ({
                  transitions: [
                    ...s.transitions,
                    { id, source, target, ...fields, reads: tapeCount ? fields.reads : fields.reads.map(toRead) },
                  ],
                  transitionCounter: s.transitionCounter + 1,
                }));
                return;
              }
              if (tapeCount === 0) {
                const symbol = window.prompt('Transition symbol (type "eps" for ε):', "a") ?? "a";
                set((s) => ({
                  transitions: [
                    ...s.transitions,
                    { id, source, target, reads: [toRead(symbol)] },
                  ],
                  transitionCounter: s.transitionCounter + 1,
                }));
                return;
              }
              const reads = Array.from(
                { length: tapeCount },
                (_, i) =>
                  window.prompt(`Tape ${i + 1} — read symbol:`, BLANK_SYMBOL) ??
                  BLANK_SYMBOL,
              );
              const writes = Array.from(
                { length: tapeCount },
                (_, i) =>
                  window.prompt(`Tape ${i + 1} — write symbol:`, reads[i]) ??
                  reads[i],
              );
              const moves = Array.from(
                { length: tapeCount },
                (_, i) =>
                  (
                    window.prompt(`Tape ${i + 1} — move (L/R/S):`, "R") ?? "R"
                  ).toUpperCase() as TapeDirection,
              );
              set((s) => ({
                transitions: [
                  ...s.transitions,
                  { id, source, target, reads, writes, moves },
                ],
                transitionCounter: s.transitionCounter + 1,
              }));
            },

            updateTransition: (id, patch) =>
              set((s) => ({
                transitions: s.transitions.map((t) =>
                  t.id !== id
                    ? t
                    : { ...t, ...patch, ...(patch.reads && !s.tapeCount && { reads: patch.reads.map(toRead) }) },
                ),
              })),

            deleteElement: (id) =>
              set((s) => ({
                states: s.states.filter((st) => st.id !== id),
                transitions: s.transitions.filter(
                  (t) => t.id !== id && t.source !== id && t.target !== id,
                ),
                startState: s.startState === id ? undefined : s.startState,
              })),

            loadGraph: (graph) =>
              set({
                states: graph.states,
                transitions: graph.transitions,
                startState: graph.startState,
                alphabet: graph.alphabet ?? [],
                // keeps new ids from colliding with loaded ones
                transitionCounter: graph.transitions.reduce(
                  (max, t) => Math.max(max, Number(t.id.slice(1)) + 1 || 0),
                  0,
                ),
              }),

            setStartState: (id) => set({ startState: id }),

            setTapeCount: (n) =>
              set((s) => ({
                tapeCount: n,
                tapes: resized(s.tapes, n, []),
                heads: resized(s.heads, n, 0),
                transitions: s.transitions.map((t) => ({
                  ...t,
                  reads: resized(t.reads, n, BLANK_SYMBOL),
                  writes: t.writes
                    ? resized(t.writes, n, BLANK_SYMBOL)
                    : t.writes,
                  moves: t.moves
                    ? resized(t.moves, n, "R" as TapeDirection)
                    : t.moves,
                })),
              })),

            setTapeContent: (tapeIndex, value) =>
              set((s) => ({
                tapes: s.tapes.map((t, i) =>
                  i === tapeIndex ? value.split("") : t,
                ),
              })),

            setInput: (value) => set({ input: value }),
            setSpeed: (speed) => set({ speed }),

          }),
          {
            partialize: (s) => ({
              states: s.states,
              transitions: s.transitions,
              startState: s.startState,
              alphabet: s.alphabet,
              tapeCount: s.tapeCount,
            }),
            equality: shallow,
            limit: 100,
          },
        ),
        {
          name: `schismata-${name}`,
          storage: createJSONStorage(() => localStorage),
          partialize: (s) => ({
            states: s.states,
            transitions: s.transitions,
            startState: s.startState,
            alphabet: s.alphabet,
            tapeCount: s.tapeCount,
            input: s.input,
            speed: s.speed,
            transitionCounter: s.transitionCounter,
          }),
        },
      ),
      { name: `Schismata/${name}` },
    ),
  );

  return useStore;
}

export type AutomatonStoreHook = ReturnType<typeof createAutomatonStore>;
