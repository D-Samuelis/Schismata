// packages/core/tests/simulate-dfa.test.ts
// run with: pnpm --filter @schismata/core test

import { describe, expect, it } from "vitest";
import type { DFA } from "../src/models/dfa";
import {
  runDfa,
  simulateDfa,
  tokenize,
  HaltReason,
  StepType,
} from "../src/simulate/dfa";

// accepts words with an even number of 0s
const evenZeros: DFA = {
  states: ["e", "o"],
  alphabet: ["0", "1"],
  start: "e",
  accept: new Set(["e"]),
  transitions: new Map([
    [
      "e",
      new Map([
        ["0", "o"],
        ["1", "e"],
      ]),
    ],
    [
      "o",
      new Map([
        ["0", "e"],
        ["1", "o"],
      ]),
    ],
  ]),
};

describe("tokenize", () => {
  it("splits into symbols", () => {
    expect(tokenize("0110")).toEqual(["0", "1", "1", "0"]);
    expect(tokenize("")).toEqual([]);
  });
  it("keeps non-BMP characters whole", () => {
    expect(tokenize("a😀b")).toEqual(["a", "😀", "b"]);
  });
});

describe("runDfa", () => {
  /* it.each([
    ["", true],
    ["1", true],
    ["0", false],
    ["0110", true],
    ["010", true],
  ])("input %j -> %s", (w, expected) => {
    expect(runDfa(evenZeros, tokenize(w))).toBe(expected);
  }); */
  it.each([
    [[], true],
    [["1"], true],
    [["0"], false],
    [["0", "1", "1", "0"], true],
    [["0", "1", "0"], true],
  ])("input %j -> %s", (input, expected) => {
    expect(runDfa(evenZeros, input)).toBe(expected);
  });
});

describe("simulateDfa", () => {
  it("yields start, one move per symbol, then halt", () => {
    //const steps = [...simulateDfa(evenZeros, tokenize("01"))];
    const steps = [...simulateDfa(evenZeros, ["0", "1"])];
    expect(steps).toEqual([
      { type: StepType.START, state: "e", index: 0 },
      { type: StepType.MOVE, from: "e", to: "o", symbol: "0", index: 0 },
      { type: StepType.MOVE, from: "o", to: "o", symbol: "1", index: 1 },
      {
        type: StepType.HALT,
        state: "o",
        index: 2,
        accepted: false,
        reason: HaltReason.NON_ACCEPTING,
      },
    ]);
  });

  it("empty input: start then halt in the start state", () => {
    const steps = [...simulateDfa(evenZeros, [])];
    expect(steps).toEqual([
      { type: StepType.START, state: "e", index: 0 },
      {
        type: StepType.HALT,
        state: "e",
        index: 0,
        accepted: true,
        reason: HaltReason.ACCEPTED,
      },
    ]);
  });

  it("is lazy: nothing runs until you pull a step", () => {
    //const it = simulateDfa(evenZeros, tokenize("0"));
    const it = simulateDfa(evenZeros, ["0"]);
    expect(it.next().value).toMatchObject({ type: StepType.START });
    expect(it.next().value).toMatchObject({ type: StepType.MOVE });
    expect(it.next().value).toMatchObject({ type: StepType.HALT });
    expect(it.next().done).toBe(true);
  });

  it("rejects a symbol outside the alphabet, at the right index", () => {
    const last = [...simulateDfa(evenZeros, ["0", "2", "0"])].at(-1);
    expect(last).toEqual({
      type: StepType.HALT,
      state: "o",
      index: 1,
      accepted: false,
      reason: HaltReason.INVALID_SYMBOL,
    });
  });

  it("rejects on a missing transition (partial DFA)", () => {
    const partial: DFA = {
      ...evenZeros,
      transitions: new Map([["e", new Map([["0", "o"]])]]),
    };
    const last = [...simulateDfa(partial, ["0", "0"])].at(-1);
    expect(last).toEqual({
      type: StepType.HALT,
      state: "o",
      index: 1,
      accepted: false,
      reason: HaltReason.NO_TRANSITION,
    });
  });

  it("never yields anything after halt", () => {
    const steps = [...simulateDfa(evenZeros, ["2", "0", "1"])];
    expect(steps.filter((s) => s.type === StepType.HALT)).toHaveLength(1);
    expect(steps.at(-1)?.type).toBe(StepType.HALT);
  });
});
