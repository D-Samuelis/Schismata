// apps/web/src/components/TransitionTable/DeltaTable.tsx

import { useState } from "react";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { nextStateId, nextStatePosition } from "../../utils/stateIds";
import type { AutomatonStore } from "../../store/createAutomatonStore";
import { CellInput, TABLE, TABLE_ACTION, TD, TH, TR, TableFrame } from "../ui/TableCells";

/** δ of a finite automaton: one row per state, one column per symbol. */
export function DeltaTable({ sim, nondeterministic }: { sim: AutomatonStore; nondeterministic: boolean }) {
  const { states, transitions, alphabet, startState } = sim;
  const [newSymbol, setNewSymbol] = useState("");
  const symbols = [...new Set([...alphabet, ...transitions.map((t) => t.reads[0])])].filter((a) => a && a !== "ε");
  const columns = nondeterministic || transitions.some((t) => t.reads[0] === "ε") ? [...symbols, "ε"] : symbols;

  const targets = (source: string, symbol: string) =>
    transitions.filter((t) => t.source === source && t.reads[0] === symbol).map((t) => t.target).join(", ");

  const setTargets = (source: string, symbol: string, raw: string) => {
    const next = [...new Set(raw.split(",").map((x) => x.trim()).filter(Boolean))];
    if (next.some((q) => !states.some((s) => s.id === q))) return false;
    if (!nondeterministic && next.length > 1) return false;
    let id = transitions.reduce((max, t) => Math.max(max, Number(t.id.slice(1)) + 1 || 0), 0);
    sim.loadGraph({
      states,
      startState,
      alphabet: symbols,
      transitions: [
        ...transitions.filter((t) => t.source !== source || t.reads[0] !== symbol),
        ...next.map((target) => ({ id: `t${id++}`, source, target, reads: [symbol] })),
      ],
    });
  };

  const addSymbol = () => {
    const a = newSymbol.normalize("NFC");
    if (Array.from(a).length !== 1 || a === "ε" || symbols.includes(a)) return;
    sim.loadGraph({ states, transitions, startState, alphabet: [...symbols, a] });
    setNewSymbol("");
  };

  return (
    <>
      <div className="mb-1 flex items-center gap-2">
        <button type="button" className={TABLE_ACTION} onClick={() => sim.addState(nextStateId(states), nextStatePosition(states.length))}>
          <IconPlus size={14} /> Add state
        </button>
        <input
          aria-label="New symbol"
          placeholder="symbol"
          maxLength={2}
          value={newSymbol}
          onChange={(e) => setNewSymbol(e.currentTarget.value)}
          onKeyDown={(e) => e.key === "Enter" && addSymbol()}
          className="w-16 rounded border border-[var(--sc-border)] bg-transparent px-2 text-xs"
        />
        <button type="button" className={TABLE_ACTION} onClick={addSymbol}>
          <IconPlus size={14} /> Add symbol
        </button>
      </div>
      <TableFrame>
        <table className={TABLE}>
          <thead>
            <tr>
              <th className={TH}>Start</th>
              <th className={TH}>Accept</th>
              <th className={TH}>State</th>
              {columns.map((a) => <th key={a} className={TH}>{a}</th>)}
              <th className={TH} />
            </tr>
          </thead>
          <tbody>
            {states.map((s) => (
              <tr key={s.id} className={TR}>
                <td className={`${TD} text-center`}>
                  <input type="radio" aria-label={`${s.id} is start`} checked={s.id === startState} onChange={() => sim.setStartState(s.id)} />
                </td>
                <td className={`${TD} text-center`}>
                  <input type="checkbox" aria-label={`${s.id} is accepting`} checked={!!s.accept} onChange={() => sim.toggleAccept(s.id)} />
                </td>
                <td className={TD}>
                  <CellInput
                    value={s.id}
                    label="State name"
                    onCommit={(v) => {
                      const id = v.trim();
                      if (!id || id.includes(",") || states.some((o) => o.id === id)) return false;
                      sim.renameState(s.id, id);
                    }}
                  />
                </td>
                {columns.map((a) => (
                  <td key={a} className={TD}>
                    <CellInput value={targets(s.id, a)} label={`δ(${s.id}, ${a})`} onCommit={(v) => setTargets(s.id, a, v)} />
                  </td>
                ))}
                <td className={`${TD} text-center`}>
                  <button type="button" className={TABLE_ACTION} aria-label={`Delete ${s.id}`} onClick={() => sim.deleteElement(s.id)}>
                    <IconTrash size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableFrame>
    </>
  );
}
