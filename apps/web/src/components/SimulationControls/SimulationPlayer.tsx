// apps/web/src/components/SimulationControls/SimulationPlayer.tsx

import { tokenizeChars } from "@schismata/core";
import { Paper } from "@mantine/core";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useSimulationStore } from "../../simulation/simulationStore";
import { TapeView } from "../TapeView/TapeView";
import { SimulationControls } from "./SimulationControls";

/** Floating run panel: the input being scanned, with the playback controls. */
export function SimulationPlayer() {
  const { sim, player } = useWorkspace();
  const frame = useSimulationStore((s) => s.frames[s.index]);
  const status =
    frame?.accepted === undefined ? "running" : frame.accepted ? "accept" : "reject";

  return (
    <Paper withBorder shadow="md" p="xs" className="absolute bottom-3 left-1/2 z-20 w-[min(640px,95%)] -translate-x-1/2">
      {frame && (
        <TapeView
          label="Input"
          tapes={[tokenizeChars(sim.input)]}
          heads={[frame.position]}
          state={frame.states.join(", ")}
          status={status}
          speedMs={1000 / sim.speed}
        />
      )}
      <SimulationControls
        status={player.status}
        accepted={player.accepted}
        errors={player.errors}
        input={sim.input}
        onInputChange={sim.setInput}
        onStep={player.step}
        onPlay={player.play}
        onPause={player.pause}
        onReset={player.reset}
        speed={sim.speed}
        onSpeedChange={player.setSpeed}
      />
    </Paper>
  );
}
