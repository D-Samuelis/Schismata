// apps/web/src/simulation/simulationStore.ts

import { create } from "zustand";
import type { ModeId } from "../types/automaton";
import { dfaFrames, nfaFrames, type Frame } from "./frames";
import { toDfa, toNfa, type Graph } from "./toCore";

export type Status = "idle" | "running" | "paused" | "done";

export interface Run {
  type: ModeId;
  graph: Graph;
  input: string;
}

interface SimulationState {
  frames: Frame[];
  index: number;
  playing: boolean;
  errors: string[];
  step: (run: Run) => void;
  play: (run: Run, speed: number) => void;
  pause: () => void;
  reset: () => void;
}

function build({ type, graph, input }: Run): { frames: Frame[]; errors: string[] } {
  if (type === "tm") return { frames: [], errors: ["TM simulation is not available yet."] };
  if (type === "dfa") {
    const r = toDfa(graph);
    return r.ok ? { frames: dfaFrames(r.automaton, input), errors: [] } : { frames: [], errors: r.errors };
  }
  const r = toNfa(graph);
  return r.ok ? { frames: nfaFrames(r.automaton, input), errors: [] } : { frames: [], errors: r.errors };
}

export const statusOf = (s: SimulationState): Status => {
  if (!s.frames.length) return "idle";
  if (s.playing) return "running";
  return s.index === s.frames.length - 1 ? "done" : "paused";
};

let timer: ReturnType<typeof setInterval> | undefined;

export const useSimulationStore = create<SimulationState>()((set, get) => {
  const pause = () => {
    clearInterval(timer);
    set({ playing: false });
  };
  const advance = () => {
    const { index, frames } = get();
    if (index < frames.length - 1) set({ index: index + 1 });
    if (get().index >= get().frames.length - 1) pause();
  };

  return {
    frames: [],
    index: 0,
    playing: false,
    errors: [],
    pause,
    step: (run) => {
      if (get().frames.length) advance();
      else set({ ...build(run), index: 0 });
    },
    play: (run, speed) => {
      clearInterval(timer);
      const { frames, index } = get();
      if (!frames.length) set({ ...build(run), index: 0 });
      else if (index === frames.length - 1) set({ index: 0 });
      if (!get().frames.length) return;
      set({ playing: true });
      timer = setInterval(advance, 1000 / speed);
    },
    reset: () => {
      pause();
      set({ frames: [], index: 0, errors: [] });
    },
  };
});
