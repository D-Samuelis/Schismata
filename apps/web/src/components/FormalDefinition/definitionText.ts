// apps/web/src/components/FormalDefinition/definitionText.ts

import type { AutomatonState, AutomatonTransition } from "../../types/automaton";

export interface Definition {
  states: AutomatonState[];
  transitions: AutomatonTransition[];
  startState?: string;
  alphabet: string[];
}

const symbol = (s: string) => (/^(eps|epsilon)$/i.test(s) ? "ε" : s.normalize("NFC"));
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function toText(d: Definition): string {
  const used = d.transitions.map((t) => t.reads[0]).filter((r) => r && r !== "ε");
  return [
    `Q = ${d.states.map((s) => s.id).join(", ")}`,
    `Σ = ${[...new Set([...d.alphabet, ...used])].join(", ")}`,
    `q_0 = ${d.startState ?? ""}`,
    `F = ${d.states.filter((s) => s.accept).map((s) => s.id).join(", ")}`,
    "δ:",
    ...d.transitions.map((t) => `${t.source}, ${t.reads[0]} -> ${t.target}`),
  ].join("\n");
}

/** Parses the text form of a finite automaton. Existing states keep their position. */
export function fromText(text: string, previous: AutomatonState[]): Definition {
  const fields: Record<string, string> = {};
  const rules: [string, string, string][] = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line === "δ:") return;
    const field = /^(Q|Σ|Sigma|q_?0|F)\s*=(.*)$/.exec(line);
    if (field) {
      fields[field[1] === "Sigma" ? "Σ" : field[1]] = field[2].trim();
      return;
    }
    const rule = /^([^,]+),\s*(\S+)\s*->(.+)$/.exec(line);
    if (!rule) throw new Error(`Line ${i + 1}: expected "q0, a -> q1".`);
    for (const to of list(rule[3])) rules.push([rule[1].trim(), symbol(rule[2]), to]);
  });

  const ids = [...new Set(list(fields.Q ?? ""))];
  const accept = list(fields.F ?? "");
  const start = fields.q_0 || fields.q0 || undefined;
  const alphabet = [...new Set(list(fields["Σ"] ?? "").map(symbol))];
  const unknown = [start, ...accept, ...rules.flatMap(([a, , b]) => [a, b])].find((q) => q && !ids.includes(q));
  if (unknown) throw new Error(`State "${unknown}" is not listed in Q.`);
  const bad = alphabet.find((a) => Array.from(a).length !== 1 || a === "ε");
  if (bad) throw new Error(`"${bad}" is not a valid alphabet symbol.`);
  const extra = rules.find(([, a]) => a !== "ε" && !alphabet.includes(a));
  if (extra) throw new Error(`Symbol "${extra[1]}" is not listed in Σ.`);

  return {
    startState: start,
    alphabet,
    states: ids.map((id, i) => ({
      ...(previous.find((s) => s.id === id) ?? { id, x: 80 + (i % 5) * 110, y: 80 + Math.floor(i / 5) * 110 }),
      accept: accept.includes(id),
    })),
    transitions: rules.map(([source, read, target], i) => ({ id: `t${i}`, source, target, reads: [read] })),
  };
}
