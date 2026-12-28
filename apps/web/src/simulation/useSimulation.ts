// apps/web/src/simulation/useSimulation.ts

import { useEffect } from "react";
import type { AutomatonStore } from "../store/createAutomatonStore";
import type { ModeId } from "../types/automaton";
import { statusOf, useSimulationStore, type Run } from "./simulationStore";

/** Binds the player to the active automaton. Call once, in Workspace. */
export function useSimulation(type: ModeId, sim: AutomatonStore) {
  const status = useSimulationStore(statusOf);
  const errors = useSimulationStore((s) => s.errors);
  const accepted = useSimulationStore((s) => s.frames[s.index]?.accepted);
  const { step, play, pause, reset } = useSimulationStore.getState();

  const run: Run = {
    type,
    input: sim.input,
    graph: { states: sim.states, transitions: sim.transitions, startState: sim.startState, alphabet: sim.alphabet },
  };

  // A run is stale once the automaton or input changes. Moving a state does not count.
  const signature = JSON.stringify([
    type, sim.input, sim.startState, sim.transitions, sim.alphabet,
    sim.states.map((s) => [s.id, s.accept]),
  ]);
  useEffect(() => reset(), [signature, reset]);

  return {
    status,
    errors,
    accepted,
    step: () => step(run),
    play: () => play(run, sim.speed),
    pause,
    reset,
    setSpeed: (speed: number) => {
      sim.setSpeed(speed);
      if (status === "running") play(run, speed);
    },
  };
}
