// apps/web/src/components/WorkspacePanels/WorkspacePanels.tsx

import type { PanelId } from "../../config/workspaceLayout";
import type { EditMode } from "../../types/automaton";
import { useWorkspace, PanelShell } from "../../context/WorkspaceContext";
import { useSimulationStore } from "../../simulation/simulationStore";
import { SimulationPlayer } from "../SimulationControls/SimulationPlayer";
import { AutomatonGraph } from "../AutomatonGraph/AutomatonGraph";
import { EditorToolbar } from "../EditorToolbar/EditorToolbar";
import { FormalDefinition } from "../FormalDefinition/FormalDefinition";
import { DeltaTable } from "../TransitionTable/DeltaTable";
import { TransitionTable } from "../TransitionTable/TransitionTable";
import { StatesTable } from "../StatesTable/StatesTable";
import { TapeViewDemo } from "../TapeView/TapeViewDemo";

const MODE_HINT: Record<EditMode, string> = {
  select:
    "Drag states to move them. Double-click a state to toggle accepting. Right-click for more.",
  "add-state": "Click on the canvas to place a state.",
  "add-transition":
    "Drag from a state's handle onto another state (or itself) to add a transition.",
  delete: "Click a state or transition to delete it.",
};

function GraphPanel() {
  const { sim, editMode, setEditMode, graphRef, setMenu } = useWorkspace();
  const frame = useSimulationStore((s) => s.frames[s.index]);
  return (
    <div className="relative h-full w-full">
      <AutomatonGraph
        ref={graphRef}
        states={sim.states}
        transitions={sim.transitions}
        frame={frame}
        startState={sim.startState}
        editMode={editMode}
        onAddState={sim.addState}
        onMoveState={sim.moveState}
        onAddTransition={sim.addTransition}
        onToggleAccept={sim.toggleAccept}
        onDeleteElement={sim.deleteElement}
        onContextMenu={(id, kind, x, y) => setMenu({ id, kind, x, y })}
      />
      <div className="absolute left-3 top-3 z-10">
        <EditorToolbar mode={editMode} onModeChange={setEditMode} />
      </div>
      <div className="pointer-events-none absolute right-3 top-3 z-10 max-w-[50%] text-right text-xs text-[var(--sc-muted-foreground)]">
        {MODE_HINT[editMode]}
      </div>
      <SimulationPlayer />
    </div>
  );
}

function TapePanel() {
  // Demo tape for now. To go back to the live tape:
  //   import { TapeView } from "../TapeView/TapeView";
  //   const { sim } = useWorkspace();
  //   <TapeView tapes={sim.tapes} heads={sim.heads}
  //             editable onEditTape={sim.setTapeContent} />
  return (
    <PanelShell>
      <TapeViewDemo />
    </PanelShell>
  );
}

function FormalDefinitionPanel() {
  const { modeId, sim } = useWorkspace();
  return (
    <PanelShell>
      <FormalDefinition
        modeId={modeId}
        tapeCount={sim.tapeCount}
        states={sim.states}
        transitions={sim.transitions}
        startState={sim.startState}
        alphabet={sim.alphabet}
        onApply={sim.loadGraph}
      />
    </PanelShell>
  );
}

function TransitionTablePanel() {
  const { modeId, sim } = useWorkspace();
  if (modeId !== "tm")
    return (
      <PanelShell>
        <DeltaTable sim={sim} nondeterministic={modeId === "nfa"} />
      </PanelShell>
    );
  return (
    <PanelShell>
      <StatesTable
        states={sim.states}
        startState={sim.startState}
        onAddState={sim.addState}
        onRename={sim.renameState}
        onDelete={sim.deleteElement}
        onSetStart={sim.setStartState}
        onToggleAccept={sim.toggleAccept}
      />
      <TransitionTable
        modeId={modeId}
        tapeCount={sim.tapeCount}
        states={sim.states}
        transitions={sim.transitions}
        onUpdateTransition={sim.updateTransition}
        onDeleteTransition={sim.deleteElement}
        onAddTransition={sim.addTransition}
      />
    </PanelShell>
  );
}

export const PANEL_COMPONENTS: Record<PanelId, React.FC> = {
  graph: GraphPanel,
  tape: TapePanel,
  formalDefinition: FormalDefinitionPanel,
  transitionTable: TransitionTablePanel,
};
