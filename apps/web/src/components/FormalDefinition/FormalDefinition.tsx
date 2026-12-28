// apps/web/src/components/FormalDefinition/FormalDefinition.tsx

import { useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Button, Group, Paper, Text, Textarea } from "@mantine/core";
import type { AutomatonState, AutomatonTransition, ModeId } from "../../types/automaton";
import { fromText, toText, type Definition } from "./definitionText";
import { isTM, BLANK_SYMBOL } from "../../types/automaton";

interface FormalDefinitionProps {
  modeId: ModeId;
  tapeCount: number;
  states: AutomatonState[];
  transitions: AutomatonTransition[];
  startState?: string;
  alphabet: string[];
  onApply: (d: Definition) => void;
}

const escape = (s: string) =>
  s.replace(/[\\{}$&#%_^~]/g, (c) =>
    c === "\\" ? "\\backslash{}" : c === "^" ? "\\hat{}" : c === "~" ? "\\sim{}" : `\\${c}`,
  );
  
const name = (s: string) => {
  const m = /^([A-Za-z]+)_(?:\{(\w+)\}|(\w+))$/.exec(s);
  return m ? `${m[1]}_{${m[2] ?? m[3]}}` : `\\mathrm{${escape(s)}}`;
};
const set = (items: string[]) => (items.length ? `\\{${items.join(", ")}\\}` : "\\emptyset");
const symbol = (s: string) => (s === BLANK_SYMBOL ? "\\sqcup" : `\\mathtt{${escape(s)}}`);

export function FormalDefinition({ modeId, tapeCount, states, transitions, startState, alphabet, onApply }: FormalDefinitionProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const tm = isTM(modeId);
  const reads = new Set([...alphabet, ...transitions.flatMap((t) => t.reads)].filter((r) => r !== BLANK_SYMBOL && r !== "ε"));
  const gamma = new Set([...reads, ...transitions.flatMap((t) => t.writes ?? []), BLANK_SYMBOL]);
  const lines = [
    tm ? "M &= (Q, \\Sigma, \\Gamma, \\delta, q_0, \\sqcup, F)" : "M &= (Q, \\Sigma, \\delta, q_0, F)",
    `Q &= ${set(states.map((s) => name(s.id)))}`,
    `\\Sigma &= ${set([...reads].map(symbol))}`,
    ...(tm ? [`\\Gamma &= ${set([...gamma].map(symbol))}`] : []),
    `q_0 &= ${startState ? name(startState) : "\\text{not set}"}`,
    `F &= ${set(states.filter((s) => s.accept).map((s) => name(s.id)))}`,
    ...(tm && tapeCount > 1 ? [`k &= ${tapeCount}`] : []),
  ];
  const tex = `\\begin{aligned}\n${lines.join(" \\\\\n")}\n\\end{aligned}`;

  const apply = () => {
    try {
      onApply(fromText(draft ?? "", states));
      setDraft(null);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (draft !== null)
    return (
      <Paper withBorder p="md">
        <Textarea autosize minRows={8} ff="monospace" value={draft} onChange={(e) => setDraft(e.currentTarget.value)} />
        {error && <Text size="sm" c="red">{error}</Text>}
        <Group gap="xs" mt="xs">
          <Button size="compact-sm" onClick={apply}>Apply</Button>
          <Button size="compact-sm" variant="default" onClick={() => { setDraft(null); setError(""); }}>Cancel</Button>
        </Group>
      </Paper>
    );

  return (
    <Paper withBorder p="md">
      <div dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { displayMode: true, throwOnError: false }) }} />
      {!tm && (
        <Button size="compact-xs" mr="xs" onClick={() => setDraft(toText({ states, transitions, startState, alphabet }))}>
          Edit
        </Button>
      )}
      <Button size="compact-xs" variant="light" onClick={() => navigator.clipboard.writeText(`\\[\n${tex}\n\\]`)}>
        Copy LaTeX
      </Button>
    </Paper>
  );
}
